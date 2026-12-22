<?php

namespace Tests\Feature\Erp;

use App\Models\Document;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\BaselineTestCase;

class ContractTest extends BaselineTestCase
{
    public function test_contract_is_attached_viewed_replaced_and_deleted(): void
    {
        Storage::fake('local');
        $card = ['name' => 'أحمد علي', 'phone_number' => '07701234567', 'card_number' => '6001'];

        // لا يُعرض لغير المسجلين
        $this->post('/erp/subscriptions', $card)->assertRedirect('/login');

        $this->actingAs(User::factory()->create(['email_verified_at' => now()]));

        // نوع غير مسموح وحجم كبير
        $this->post('/erp/subscriptions', $card + ['contract' => UploadedFile::fake()->create('x.exe', 10, 'application/x-msdownload')])->assertSessionHasErrors('contract');
        $this->post('/erp/subscriptions', $card + ['contract' => UploadedFile::fake()->create('big.pdf', 11000, 'application/pdf')])->assertSessionHasErrors('contract');
        $this->assertSame(0, Subscription::count());

        // إضافة بطاقة مع عقد
        $this->post('/erp/subscriptions', $card + ['contract' => UploadedFile::fake()->create('عقد.pdf', 120, 'application/pdf')])->assertSessionHasNoErrors();
        $subscription = Subscription::where('subscription_number', '6001')->firstOrFail();
        $document = $subscription->contract;
        $this->assertSame('عقد.pdf', $document->original_name);
        Storage::disk('local')->assertExists($document->path);

        // يظهر في قائمة البطاقات دون كشف المسار
        $this->get('/erp/subscriptions')->assertInertia(fn ($page) => $page
            ->where('subscriptions.0.contract.original_name', 'عقد.pdf')
            ->missing('subscriptions.0.contract.path'));

        // العرض للمسجلين فقط
        $this->get("/erp/subscriptions/{$subscription->id}/contract")->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        auth()->logout();
        $this->get("/erp/subscriptions/{$subscription->id}/contract")->assertRedirect('/login');
        $this->actingAs(User::factory()->create(['email_verified_at' => now()]));

        // الاستبدال يحذف الملف القديم
        $old = $document->path;
        $this->post("/erp/subscriptions/{$subscription->id}/contract", ['contract' => UploadedFile::fake()->image('scan.png')])->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($old);
        $this->assertSame(1, Document::where('subscription_id', $subscription->id)->count());

        // التعديل مع ملف جديد
        $this->post("/erp/subscriptions/{$subscription->id}", ['_method' => 'put'] + $card + ['contract' => UploadedFile::fake()->create('new.pdf', 50, 'application/pdf')])->assertSessionHasNoErrors();
        $this->assertSame('new.pdf', $subscription->fresh()->contract->original_name);

        // الحذف يزيل الملف والسجل
        $path = $subscription->fresh()->contract->path;
        $this->delete("/erp/subscriptions/{$subscription->id}/contract")->assertSessionHas('success');
        Storage::disk('local')->assertMissing($path);
        $this->assertNull($subscription->fresh()->contract);
        $this->get("/erp/subscriptions/{$subscription->id}/contract")->assertNotFound();
    }
}
