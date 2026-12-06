<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    private function fakeCart(int $userId, array $items): void
    {
        Http::fake(function (ClientRequest $request) use ($userId, $items) {
            if ($request->method() === 'GET' && str_ends_with($request->url(), "/carts/{$userId}")) {
                return Http::response(['data' => ['user_id' => $userId, 'items' => $items]], 200);
            }

            if ($request->method() === 'DELETE' && str_ends_with($request->url(), "/carts/{$userId}")) {
                return Http::response(['data' => ['deleted_items' => count($items)]], 200);
            }

            if (str_contains($request->url(), '/products/10')) {
                return Http::response(['data' => [
                    'id' => 10,
                    'name' => 'Keyboard',
                    'price' => '125000.50',
                    'stock' => 10,
                ]], 200);
            }

            return Http::response(['message' => 'Not found'], 404);
        });
    }

    private function ownedOrder(int $userId = 7, string $status = 'PENDING'): Order
    {
        $order = Order::create([
            'user_id' => $userId,
            'status' => $status,
            'total_amount' => '250001.00',
        ]);

        $order->items()->create([
            'product_id' => 10,
            'product_name' => 'Keyboard',
            'unit_price' => '125000.50',
            'quantity' => 2,
            'subtotal' => '250001.00',
        ]);

        return $order->load('items');
    }

    public function test_health_endpoint_returns_service_status(): void
    {
        $this->getJson('/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('service', 'order-service');
    }

    public function test_checkout_creates_order_and_clears_cart(): void
    {
        $this->fakeCart(7, [['product_id' => 10, 'quantity' => 2]]);

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])->postJson('/orders', ['user_id' => 7])
            ->assertCreated()
            ->assertJsonPath('message', 'Pesanan berhasil dibuat')
            ->assertJsonPath('data.user_id', 7)
            ->assertJsonPath('data.status', 'PENDING')
            ->assertJsonPath('data.total_amount', 250001)
            ->assertJsonPath('data.items.0.product_name', 'Keyboard')
            ->assertJsonPath('data.items.0.quantity', 2)
            ->assertJsonPath('data.items.0.subtotal', 250001);

        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('order_items', 1);
        Http::assertSent(fn (ClientRequest $request) => $request->method() === 'DELETE'
            && str_ends_with($request->url(), '/carts/7'));
    }

    public function test_checkout_rejects_an_empty_cart(): void
    {
        $this->fakeCart(7, []);

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])->postJson('/orders', ['user_id' => 7])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Keranjang kosong');

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_checkout_rejects_insufficient_stock_without_creating_order(): void
    {
        Http::fake(function (ClientRequest $request) {
            if ($request->method() === 'GET' && str_ends_with($request->url(), '/carts/7')) {
                return Http::response(['data' => ['user_id' => 7, 'items' => [
                    ['product_id' => 10, 'quantity' => 20],
                ]]], 200);
            }

            if (str_ends_with($request->url(), '/products/10')) {
                return Http::response(['data' => [
                    'id' => 10, 'name' => 'Keyboard', 'price' => '125000.50', 'stock' => 5,
                ]], 200);
            }

            return Http::response(['data' => ['deleted_items' => 0]], 200);
        });

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])->postJson('/orders', ['user_id' => 7])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Stok Keyboard tidak mencukupi: diminta 20, tersedia 5');

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_checkout_returns_503_when_cart_service_is_unavailable(): void
    {
        Http::fake(['*' => Http::response(['message' => 'Unavailable'], 503)]);

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])->postJson('/orders', ['user_id' => 7])
            ->assertStatus(503)
            ->assertJsonPath('message', 'Cart service tidak dapat dihubungi, coba lagi nanti');

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_customer_cannot_create_an_order_for_another_user(): void
    {
        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->postJson('/orders', ['user_id' => 8])
            ->assertForbidden();

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_checkout_rejects_invalid_user_id(): void
    {
        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])->postJson('/orders', ['user_id' => 0])
            ->assertStatus(422)
            ->assertJsonPath('message', 'Data yang dikirim tidak valid');

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])->postJson('/orders', [])
            ->assertStatus(422);
    }

    public function test_user_can_only_list_their_own_orders_and_filter_by_status(): void
    {
        $this->ownedOrder(7, 'PENDING');
        $this->ownedOrder(7, 'PAID');
        $this->ownedOrder(8, 'PENDING');

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->getJson('/orders/user/7?status=PAID')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.status', 'PAID');

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->getJson('/orders/user/8')
            ->assertForbidden();
    }

    public function test_customer_can_view_only_their_own_order(): void
    {
        $own = $this->ownedOrder(7);
        $other = $this->ownedOrder(8);

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->getJson("/orders/{$own->id}")
            ->assertOk()
            ->assertJsonPath('data.user_id', 7);

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->getJson("/orders/{$other->id}")
            ->assertForbidden();
    }

    public function test_admin_can_view_another_users_order(): void
    {
        $order = $this->ownedOrder(8);

        $this->withHeaders(['X-User-Id' => '99', 'X-User-Role' => 'admin'])
            ->getJson("/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.user_id', 8);
    }

    public function test_customer_can_pay_their_pending_order_once(): void
    {
        $order = $this->ownedOrder(7);

        $headers = ['X-User-Id' => '7', 'X-User-Role' => 'customer'];
        $this->withHeaders($headers)
            ->patchJson("/orders/{$order->id}/pay")
            ->assertOk()
            ->assertJsonPath('data.status', 'PAID');

        $this->withHeaders($headers)
            ->patchJson("/orders/{$order->id}/pay")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Pesanan berstatus PAID, hanya pesanan PENDING yang dapat dibayar');
    }

    public function test_customer_cannot_pay_another_users_order(): void
    {
        $order = $this->ownedOrder(8);

        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->patchJson("/orders/{$order->id}/pay")
            ->assertForbidden();

        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'PENDING']);
    }

    public function test_invalid_order_status_filter_is_rejected(): void
    {
        $this->withHeaders(['X-User-Id' => '7', 'X-User-Role' => 'customer'])
            ->getJson('/orders/user/7?status=CANCELLED')
            ->assertStatus(422)
            ->assertJsonPath('message', 'Data yang dikirim tidak valid');
    }
}
