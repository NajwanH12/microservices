<?php

namespace App\Http\Controllers;

use App\Exceptions\OrderConflictException;
use App\Exceptions\OrderNotFoundException;
use App\Exceptions\ServiceUnavailableException;
use App\Http\Requests\ListOrdersRequest;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orderService) {}

    public function store(StoreOrderRequest $request): JsonResponse
    {
        try {
            $userId = (int) $request->validated()['user_id'];
            if ($denied = $this->denyIfNotOwner($request, $userId)) {
                return $denied;
            }

            $order = $this->orderService->checkout($userId);

            return response()->json([
                'message' => 'Pesanan berhasil dibuat',
                'data' => (new OrderResource($order))->resolve($request),
            ], 201);
        } catch (OrderConflictException $exception) {
            return response()->json(['message' => $exception->getMessage()], 409);
        } catch (ServiceUnavailableException $exception) {
            return $this->serviceUnavailableResponse($exception);
        } catch (Throwable $exception) {
            return $this->serverErrorResponse($exception, 'membuat pesanan');
        }
    }

    public function show(Request $request, int $id): JsonResponse
    {
        try {
            $order = $this->orderService->getOrder($id);
            if ($denied = $this->denyIfNotOwner($request, (int) $order->user_id)) {
                return $denied;
            }

            return response()->json([
                'message' => 'Berhasil mengambil pesanan',
                'data' => (new OrderResource($order))->resolve(request()),
            ]);
        } catch (OrderNotFoundException $exception) {
            return response()->json(['message' => $exception->getMessage()], 404);
        } catch (Throwable $exception) {
            return $this->serverErrorResponse($exception, 'mengambil pesanan');
        }
    }

    public function indexForUser(ListOrdersRequest $request, int $userId): JsonResponse
    {
        try {
            if ($denied = $this->denyIfNotOwner($request, $userId)) {
                return $denied;
            }

            $orders = $this->orderService->getUserOrders(
                $userId,
                $request->validated()['status'] ?? null,
            );

            return response()->json([
                'message' => 'Berhasil mengambil daftar pesanan',
                'data' => OrderResource::collection($orders)->resolve($request),
            ]);
        } catch (Throwable $exception) {
            return $this->serverErrorResponse($exception, 'mengambil daftar pesanan');
        }
    }

    public function pay(Request $request, int $id): JsonResponse
    {
        try {
            $existingOrder = $this->orderService->getOrder($id);
            if ($denied = $this->denyIfNotOwner($request, (int) $existingOrder->user_id)) {
                return $denied;
            }

            $order = $this->orderService->payOrder($id);

            return response()->json([
                'message' => 'Pesanan berhasil dibayar',
                'data' => (new OrderResource($order))->resolve(request()),
            ]);
        } catch (OrderNotFoundException $exception) {
            return response()->json(['message' => $exception->getMessage()], 404);
        } catch (OrderConflictException $exception) {
            return response()->json(['message' => $exception->getMessage()], 409);
        } catch (Throwable $exception) {
            return $this->serverErrorResponse($exception, 'membayar pesanan');
        }
    }

    private function denyIfNotOwner(Request $request, int $ownerId): ?JsonResponse
    {
        $userId = (int) $request->header('X-User-Id', 0);
        $isAdmin = $request->header('X-User-Role') === 'admin';

        if (! $isAdmin && $ownerId !== $userId) {
            return response()->json(['message' => 'Pesanan ini bukan milikmu'], 403);
        }

        return null;
    }

    private function serviceUnavailableResponse(ServiceUnavailableException $exception): JsonResponse
    {
        Log::error('Gagal berkomunikasi dengan service lain', [
            'service' => $exception->service,
            'error' => $exception->getPrevious()?->getMessage() ?? $exception->getMessage(),
        ]);

        $message = $exception->service === 'product-service'
            ? 'Product service tidak dapat dihubungi, coba lagi nanti'
            : 'Cart service tidak dapat dihubungi, coba lagi nanti';

        $body = ['message' => $message];

        if (config('app.debug')) {
            $body['error'] = $exception->getPrevious()?->getMessage() ?? $exception->getMessage();
        }

        return response()->json($body, 503);
    }

    private function serverErrorResponse(Throwable $exception, string $action): JsonResponse
    {
        Log::error("Gagal {$action}", [
            'error' => $exception->getMessage(),
            'file' => $exception->getFile(),
            'line' => $exception->getLine(),
        ]);

        $body = ['message' => "Gagal {$action}"];

        if (config('app.debug')) {
            $body['error'] = $exception->getMessage();
            $body['location'] = $exception->getFile().':'.$exception->getLine();
        }

        return response()->json($body, 500);
    }
}
