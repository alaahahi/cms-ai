<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\UserType;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class AdminUserSeeder extends Seeder
{
    public function run()
    {
        // المستودع عام: كلمة المرور تأتي من البيئة ولا تُكتب في الكود
        $password = env('ADMIN_PASSWORD');
        if (! $password) {
            $this->command?->warn('AdminUserSeeder: عيّن ADMIN_PASSWORD في .env لإنشاء حساب الأدمن');

            return;
        }

        $adminType = UserType::firstOrCreate(['name' => 'admin']);

        $user = User::withTrashed()->updateOrCreate(
            ['email' => 'admin@hayat-card.com'],
            [
                'name' => 'Admin',
                'password' => Hash::make($password),
                'type_id' => $adminType->id,
                'email_verified_at' => now(),
                'deleted_at' => null,
            ]
        );

        if (method_exists($user, 'syncRoles')) {
            Role::findOrCreate('admin', 'web');
            Role::findOrCreate('super_admin', 'web');
            $user->syncRoles(['admin', 'super_admin']);
        }
    }
}
