<?php

namespace Tests\Feature\Erp;

use App\Models\User;
use App\Models\UserType;
use Illuminate\Support\Facades\File;
use Tests\BaselineTestCase;

class MaintenanceTest extends BaselineTestCase
{
    public function test_only_admin_can_migrate_and_manage_the_log(): void
    {
        $other = User::factory()->create(['type_id' => UserType::where('name', 'seles')->value('id')]);
        $this->actingAs($other)->get('/erp/maintenance')->assertForbidden();
        $this->actingAs($other)->post('/erp/maintenance/migrate')->assertForbidden();
        $this->actingAs($other)->delete('/erp/maintenance/log')->assertForbidden();

        // مجلد مؤقت حتى لا يُمسح لوج المشروع الحقيقي
        $storage = sys_get_temp_dir().'/hayat-maintenance-'.uniqid();
        File::ensureDirectoryExists($storage.'/logs');
        File::put($storage.'/logs/laravel.log', 'boom happened');
        $original = storage_path();
        $this->app->useStoragePath($storage);
        config(['logging.default' => 'null']);

        try {
            $this->actingAs(User::factory()->create(['type_id' => UserType::where('name', 'admin')->value('id')]));
            $this->get('/erp/maintenance')->assertInertia(fn ($page) => $page->where('log', 'boom happened'));
            $this->post('/erp/maintenance/migrate')->assertSessionHas('migrateOutput');
            $this->delete('/erp/maintenance/log')->assertRedirect();
            $this->assertSame('', File::get($storage.'/logs/laravel.log'));
        } finally {
            $this->app->useStoragePath($original);
            File::deleteDirectory($storage);
        }
    }
}
