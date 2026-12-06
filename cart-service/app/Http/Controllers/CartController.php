<?php

namespace App\Http\Controllers;

use App\Exceptions\CartItemNotFoundException;
use App\Exceptions\ProductNotFoundException;
use App\Exceptions\ProductServiceUnavailableException;
use App\Models\CartItem;
use App\Http\Requests\AddCartItemRequest;
use App\Http\Requests\UpdateCartItemRequest;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

class CartController extends Controller
{
    public function __construct(private CartService $cartService) {}

    public function index(): JsonResponse
    {
        try {
            return response()->json([
                'message' => 'Berhasil mengambil semua keranjang',
                'data' => $this->cartService->getAllCarts(),
            ]);
        } catch (Throwable $e) {
            return $this->errorResponse($e, 'mengambil semua keranjang');
        }
    }

    public function show(int $userId): JsonResponse
    {
        try {
            return response()->json([
                'message' => 'Berhasil mengambil keranjang',
                'data' => $this->cartService->getCart($userId),
            ]);
        } catch (Throwable $e) {
            return $this->errorResponse($e, 'mengambil keranjang');
        }
    }

    public function store(AddCartItemRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            $item = $this->cartService->addItem(
                $data['user_id'],
                $data['product_id'],
                $data['quantity'] ?? 1,
            );

            return response()->json([
                'message' => 'Item berhasil ditambahkan ke keranjang',
                'data' => $item,
            ], $item->wasRecentlyCreated ? 201 : 200);
        } catch (ProductNotFoundException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        } catch (ProductServiceUnavailableException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        } catch (Throwable $e) {
            return $this->errorResponse($e, 'menambahkan item');
        }
    }

    public function update(UpdateCartItemRequest $request, int $id): JsonResponse
    {
        if ($denied = $this->denyIfNotOwner($request, $id)) {
            return $denied;
        }

        try {
            $item = $this->cartService->updateQuantity(
                $id,
                $request->validated()['quantity'],
            );

            return response()->json([
                'message' => 'Jumlah item berhasil diperbarui',
                'data' => $item,
            ]);
        } catch (CartItemNotFoundException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        } catch (Throwable $e) {
            return $this->errorResponse($e, 'memperbarui item');
        }
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        if ($denied = $this->denyIfNotOwner($request, $id)) {
            return $denied;
        }

        try {
            $this->cartService->removeItem($id);

            return response()->json(['message' => 'Item berhasil dihapus dari keranjang']);
        } catch (CartItemNotFoundException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        } catch (Throwable $e) {
            return $this->errorResponse($e, 'menghapus item');
        }
    }

    public function clear(int $userId): JsonResponse
    {
        try {
            return response()->json([
                'message' => 'Keranjang berhasil dikosongkan',
                'data' => ['deleted_items' => $this->cartService->clearCart($userId)],
            ]);
        } catch (Throwable $e) {
            return $this->errorResponse($e, 'mengosongkan keranjang');
        }
    }

    private function denyIfNotOwner(Request $request, int $id): ?JsonResponse
    {
        $item = CartItem::find($id);
        if (! $item) {
            return null;
        }

        $userId = (int) $request->header('X-User-Id', 0);
        $isAdmin = $request->header('X-User-Role') === 'admin';

        if (! $isAdmin && (int) $item->user_id !== $userId) {
            return response()->json(['message' => 'Item ini bukan milikmu'], 403);
        }

        return null;
    }

    private function errorResponse(Throwable $e, string $action): JsonResponse
    {
        Log::error("Gagal {$action}", [
            'error' => $e->getMessage(),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
        ]);

        $body = ['message' => "Gagal {$action}"];

        if (config('app.debug')) {
            $body['error'] = $e->getMessage();
            $body['location'] = $e->getFile().':'.$e->getLine();
        }

        return response()->json($body, 500);
    }
}