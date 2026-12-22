<?php

use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\UserController;
use App\Http\Controllers\FormRegistrationController;
use App\Http\Controllers\ResultsController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\AccountingController;
use App\Http\Controllers\HospitalController;
use App\Models\SystemConfig;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PhoneController;
use App\Http\Controllers\Admin\AppSettingsController;
use Illuminate\Support\Facades\Artisan;
use App\Http\Controllers\Api\CardsController;
use App\Http\Controllers\Erp\DashboardController as ErpDashboardController;
use App\Http\Controllers\Erp\SubscriptionController as ErpSubscriptionController;
use App\Http\Controllers\Erp\ProviderController as ErpProviderController;
use App\Http\Controllers\Erp\VisitController as ErpVisitController;
use App\Http\Controllers\Erp\SalesController as ErpSalesController;
use App\Http\Controllers\Erp\SalesRepController as ErpSalesRepController;
use App\Http\Controllers\Erp\AppointmentController as ErpAppointmentController;
use App\Http\Controllers\Erp\CommissionSettlementController as ErpCommissionSettlementController;
use App\Http\Controllers\Erp\TicketController as ErpTicketController;
use App\Http\Controllers\Erp\InvoiceController as ErpInvoiceController;
use App\Http\Controllers\Erp\AnalyticsController as ErpAnalyticsController;
use App\Http\Controllers\Erp\SubscriptionReportController as ErpSubscriptionReportController;
use App\Http\Controllers\Erp\AppointmentReportController as ErpAppointmentReportController;



/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::resource('/users', UserController::class)->middleware(['auth', 'verified']);

Route::middleware(['web'])->group(function () {
    Route::get('/',[HospitalController::class,'index'])->name('/');
});

Route::get('/cancel', function () {
    return view('cancel');
});
Route::get('/failure', function () {
    return view('failure');
});
Route::get('/success', function () {
    return view('success');
});
Route::get('/order', function () {
    return view('order');
});
Route::post('/make-payment', [PaymentController::class, 'makePayment'])->name('make-payment');

Route::group(['middleware' => ['auth','verified']], function () {
    Route::get('/settings', [AppSettingsController::class, 'index'])->name('settings');
    Route::post('/settings/card', [AppSettingsController::class, 'card'])->name('settings.card');
    Route::post('/settings/update', [AppSettingsController::class, 'update'])->name('settings.update');
    
    // ERP Module UI (restructure plan flow)
    Route::get('dashboard', [ErpDashboardController::class, 'index'])->name('dashboard');

    Route::prefix('erp')->name('erp.')->group(function () {
        Route::get('/', [ErpDashboardController::class, 'index'])->name('dashboard');

        Route::get('users', [App\Http\Controllers\Erp\UserAccountController::class, 'index'])->name('users.index');
        Route::post('users', [App\Http\Controllers\Erp\UserAccountController::class, 'store'])->name('users.store');
        Route::delete('users/{id}', [App\Http\Controllers\Erp\UserAccountController::class, 'destroy'])->whereNumber('id')->name('users.destroy');

        Route::get('subscriptions', [ErpSubscriptionController::class, 'index'])->name('subscriptions.index');
        Route::get('subscriptions/check-card-number', [ErpSubscriptionController::class, 'checkCardNumber'])->name('subscriptions.check-card-number');
        Route::post('subscriptions', [ErpSubscriptionController::class, 'store'])->name('subscriptions.store');
        Route::put('subscriptions/{id}', [ErpSubscriptionController::class, 'update'])->whereNumber('id')->name('subscriptions.update');
        Route::delete('subscriptions/{id}', [ErpSubscriptionController::class, 'destroy'])->whereNumber('id')->name('subscriptions.destroy');
        Route::post('subscriptions/{id}/restore', [ErpSubscriptionController::class, 'restore'])->whereNumber('id')->name('subscriptions.restore');
        Route::post('subscriptions/{id}/contract', [App\Http\Controllers\Erp\SubscriptionContractController::class, 'store'])->whereNumber('id')->name('subscriptions.contract.store');
        Route::get('subscriptions/{id}/contract', [App\Http\Controllers\Erp\SubscriptionContractController::class, 'show'])->whereNumber('id')->name('subscriptions.contract.show');
        Route::delete('subscriptions/{id}/contract', [App\Http\Controllers\Erp\SubscriptionContractController::class, 'destroy'])->whereNumber('id')->name('subscriptions.contract.destroy');
        Route::get('subscriptions/{id}', [ErpSubscriptionController::class, 'show'])->whereNumber('id')->name('subscriptions.show');

        Route::get('appointments', [ErpAppointmentController::class, 'index'])->name('appointments.index');
        Route::get('appointments/upcoming', [ErpAppointmentController::class, 'upcoming'])->name('appointments.upcoming');
        Route::get('appointments/book', [ErpAppointmentController::class, 'create'])->name('appointments.create');
        Route::post('appointments', [ErpAppointmentController::class, 'store'])->name('appointments.store');
        Route::delete('appointments/{id}', [ErpAppointmentController::class, 'destroy'])->whereNumber('id')->name('appointments.destroy');
        Route::post('appointments/{id}/cancel', [ErpAppointmentController::class, 'cancel'])->name('appointments.cancel');
        Route::post('appointments/{id}/attendance', [ErpAppointmentController::class, 'attendance'])->name('appointments.attendance');
        Route::post('appointments/{id}/restore', [ErpAppointmentController::class, 'restore'])->whereNumber('id')->name('appointments.restore');

        Route::get('providers', [ErpProviderController::class, 'index'])->name('providers.index');
        Route::post('providers/verify-coverage', [ErpProviderController::class, 'verifyCoverage'])->name('providers.verify');

        Route::get('visits', [ErpVisitController::class, 'index'])->name('visits.index');
        Route::post('visits', [ErpVisitController::class, 'store'])->name('visits.store');

        Route::get('assistant', [App\Http\Controllers\Erp\AssistantController::class, 'index'])->name('assistant.index');
        Route::post('assistant', [App\Http\Controllers\Erp\AssistantController::class, 'store'])->name('assistant.store');
        Route::put('assistant/{id}', [App\Http\Controllers\Erp\AssistantController::class, 'update'])->whereNumber('id')->name('assistant.update');
        Route::delete('assistant/{id}', [App\Http\Controllers\Erp\AssistantController::class, 'destroy'])->whereNumber('id')->name('assistant.destroy');
        Route::get('doctor-shifts', [App\Http\Controllers\Erp\DoctorShiftController::class, 'index'])->name('doctor-shifts.index');
        Route::put('doctor-shifts', [App\Http\Controllers\Erp\DoctorShiftController::class, 'update'])->name('doctor-shifts.update');
        Route::post('appointment-requests/{id}/approve', [App\Http\Controllers\Erp\AppointmentRequestController::class, 'approve'])->whereNumber('id')->name('appointment-requests.approve');
        Route::post('appointment-requests/{id}/reject', [App\Http\Controllers\Erp\AppointmentRequestController::class, 'reject'])->whereNumber('id')->name('appointment-requests.reject');
        Route::get('whatsapp', [App\Http\Controllers\Erp\WhatsAppSettingsController::class, 'index'])->name('whatsapp.index');
        Route::put('whatsapp', [App\Http\Controllers\Erp\WhatsAppSettingsController::class, 'update'])->name('whatsapp.update');
        Route::get('maintenance', [App\Http\Controllers\Erp\MaintenanceController::class, 'index'])->name('maintenance.index');
        Route::post('maintenance/migrate', [App\Http\Controllers\Erp\MaintenanceController::class, 'migrate'])->name('maintenance.migrate');
        Route::delete('maintenance/log', [App\Http\Controllers\Erp\MaintenanceController::class, 'clearLog'])->name('maintenance.clear-log');
        Route::get('card-requests', [App\Http\Controllers\Erp\CardRequestController::class, 'index'])->name('card-requests.index');
        Route::delete('card-requests/{id}', [App\Http\Controllers\Erp\CardRequestController::class, 'destroy'])->whereNumber('id')->name('card-requests.destroy');

        Route::get('sales-reps', [ErpSalesRepController::class, 'index'])->name('sales-reps.index');
        Route::post('sales-reps', [ErpSalesRepController::class, 'store'])->name('sales-reps.store');
        Route::put('sales-reps/{id}', [ErpSalesRepController::class, 'update'])->whereNumber('id')->name('sales-reps.update');

        Route::get('sales', [ErpSalesController::class, 'index'])->name('sales.index');
        Route::post('sales', [ErpSalesController::class, 'store'])->name('sales.store');

        Route::get('settlements', [ErpCommissionSettlementController::class, 'index'])->name('settlements.index');
        Route::post('settlements/pay', [ErpCommissionSettlementController::class, 'pay'])->name('settlements.pay');

        Route::get('tickets', [ErpTicketController::class, 'index'])->name('tickets.index');
        Route::post('tickets', [ErpTicketController::class, 'store'])->name('tickets.store');
        Route::post('tickets/sync', [ErpTicketController::class, 'sync'])->name('tickets.sync');
        Route::post('tickets/{id}/messages', [ErpTicketController::class, 'addMessage'])->whereNumber('id')->name('tickets.messages');
        Route::post('tickets/{id}/transition', [ErpTicketController::class, 'transition'])->whereNumber('id')->name('tickets.transition');

        Route::get('invoices', [ErpInvoiceController::class, 'index'])->name('invoices.index');
        Route::post('invoices', [ErpInvoiceController::class, 'store'])->name('invoices.store');
        Route::post('invoices/sync', [ErpInvoiceController::class, 'sync'])->name('invoices.sync');
        Route::post('invoices/{id}/pay', [ErpInvoiceController::class, 'pay'])->whereNumber('id')->name('invoices.pay');
        Route::post('provider-dues', [ErpInvoiceController::class, 'createProviderDue'])->name('provider-dues.store');
        Route::post('provider-dues/{id}/pay', [ErpInvoiceController::class, 'payProviderDue'])->whereNumber('id')->name('provider-dues.pay');

        Route::get('analytics', [ErpAnalyticsController::class, 'index'])->name('analytics.index');
        Route::post('analytics/snapshot', [ErpAnalyticsController::class, 'snapshot'])->name('analytics.snapshot');

        Route::get('reports/subscriptions', [ErpSubscriptionReportController::class, 'index'])->name('reports.subscriptions.index');
        Route::get('reports/subscriptions/export', [ErpSubscriptionReportController::class, 'export'])->name('reports.subscriptions.export');
        Route::get('reports/appointments', [ErpAppointmentReportController::class, 'index'])->name('reports.appointments.index');
        Route::get('reports/appointments/export', [ErpAppointmentReportController::class, 'export'])->name('reports.appointments.export');
    });

    // Legacy dashboard kept for parallel run
    Route::get('dashboard-legacy', [DashboardController::class, 'index'])->name('dashboard.legacy');
    
    Route::get('getIndex',[UserController::class, 'getIndex'])->name("getIndex");
    Route::get('ban/{id}',[UserController::class, 'ban'])->name("ban");
    Route::get('sentToCourt/{id}',[FormRegistrationController::class, 'sentToCourt'])->name("sentToCourt");
    
    Route::get('unban/{id}',[UserController::class, 'unban'])->name("unban");
    Route::get('/userLocation/{id}',[UserController::class, 'userLocation'])->name("userLocation");
    
    Route::get('تسجيل-الاستمارة',[FormRegistrationController::class, 'create'])->name('تسجيل-الاستمارة');
    
    Route::post('formRegistrationstoreEdit/{id}',[FormRegistrationController::class, 'storeEdit'])->name('formRegistrationstoreEdit');
    
    
    Route::get('formRegistration',[FormRegistrationController::class, 'index'])->name('formRegistration');
    Route::get('PendingRequest',[FormRegistrationController::class, 'PendingRequest'])->name('PendingRequest');
    Route::get('CardsMobile',[FormRegistrationController::class, 'CardsMobile'])->name('CardsMobile');
    Route::get('CategoryCardMobile',[FormRegistrationController::class, 'CategoryCardMobile'])->name('CategoryCardMobile');
    Route::get('ServicesCardMobile',[FormRegistrationController::class, 'ServicesCardMobile'])->name('ServicesCardMobile');

    Route::post('AddCardsMobile', [FormRegistrationController::class, 'AddCardsMobile'])->name('AddCardsMobile');
    Route::post('AddCategoryCardsMobile', [FormRegistrationController::class, 'AddCategoryCardsMobile'])->name('AddCategoryCardsMobile');
    Route::post('AddCardService', [FormRegistrationController::class, 'AddCardService'])->name('AddCardService');

    
    Route::post('UpdateCardsMobile/{id}', [FormRegistrationController::class, 'UpdateCardsMobile'])->name('UpdateCardsMobile');

    Route::post('UpdateCategoryCardsMobile/{id}', [FormRegistrationController::class, 'AddCategoryCardsMobile'])->name('UpdateCategoryCardsMobile');

    Route::post('UpdateAddCardService/{id}', [FormRegistrationController::class, 'UpdateAddCardService'])->name('UpdateAddCardService');

    Route::get('formRegistrationEdit/{id}',[FormRegistrationController::class, 'formRegistrationEdit'])->name('formRegistrationEdit');
    
    
    Route::get('FormRegistrationCourt',[FormRegistrationController::class, 'court'])->name('FormRegistrationCourt');
    Route::get('FormRegistrationCompleted',[FormRegistrationController::class, 'completed'])->name('FormRegistrationCompleted');
    
    
    Route::get('getIndexFormRegistration',[FormRegistrationController::class, 'getIndex'])->name("getIndexFormRegistration");
    Route::get('getIndexPendingRequest',[FormRegistrationController::class, 'getIndexPendingRequest'])->name("getIndexPendingRequest");
    Route::get('getIndexCardsMobile',[FormRegistrationController::class, 'getIndexCardsMobile'])->name("getIndexCardsMobile");
    Route::get('getIndexCategoryCardMobile',[FormRegistrationController::class, 'getIndexCategoryCardMobile'])->name("getIndexCategoryCardMobile");
    Route::get('getIndexServicesCardMobile',[FormRegistrationController::class, 'getIndexServicesCardMobile'])->name("getIndexServicesCardMobile");

    
    
    Route::get('getIndexFormRegistrationSaved',[FormRegistrationController::class, 'getIndexSaved'])->name("getIndexFormRegistrationSaved");
    Route::get('getIndexFormRegistrationCourt',[FormRegistrationController::class, 'getIndexCourt'])->name("getIndexFormRegistrationCourt");
    Route::get('getIndexFormRegistrationCompleted',[FormRegistrationController::class, 'getIndexCompleted'])->name("getIndexFormRegistrationCompleted");
    
    
    Route::get('labResults/{id}',[FormRegistrationController::class, 'labResults'])->name('labResults');
    Route::get('labResultsEdit/{id}',[FormRegistrationController::class, 'labResultsEdit'])->name('labResultsEdit');
    
    Route::get('getIndexAccountsSelas',[FormRegistrationController::class, 'getIndexAccountsSelas'])->name('getIndexAccountsSelas');
    
    
    Route::get('doctorResults/{id}',[FormRegistrationController::class, 'doctorResults'])->name('doctorResults');
    Route::get('doctorResultsEdit/{id}',[FormRegistrationController::class, 'doctorResultsEdit'])->name('doctorResultsEdit');
    
    Route::post('results',[ResultsController::class, 'store'])->name('results');
    Route::post('resultsEdit/{id}',[ResultsController::class, 'storeEdit'])->name('resultsEdit');
    Route::post('resultsDoctor',[ResultsController::class, 'storeDoctor'])->name('resultsDoctor');
    Route::post('resultsDoctorEdit/{id}',[ResultsController::class, 'storeDoctorEdit'])->name('resultsDoctorEdit');

    
    
    Route::get('/livesearch', [FormRegistrationController::class, 'getProfiles'])->name('livesearch');
    Route::get('/livesearchSaved', [FormRegistrationController::class, 'getProfilesSaved'])->name('livesearchSaved');
    Route::get('/livesearchCompleted', [FormRegistrationController::class, 'getProfilesCompleted'])->name('livesearchCompleted');

    
    Route::get('/getcount', [DashboardController::class, 'getcountComp'])->name('getcount');
    
    Route::get('/addUserCard/{card_id}/{card}/{user_id}', [UserController::class, 'addUserCard'])->name('addUserCard');
    
    Route::get('/receiveCard', [AccountingController::class, 'receiveCard'])->name('receiveCard');
    Route::get('/paySelse/{id}', [AccountingController::class, 'paySelse'])->name('paySelse');
    Route::get('/payCard', [AccountingController::class, 'payCard'])->name('payCard');

    
    Route::get('hospital',[HospitalController::class, 'hospital'])->name('hospital');
    Route::get('hospitalAdd',[HospitalController::class, 'create'])->name('hospitalAdd');
    Route::get('hospitalEdit/{id}',[HospitalController::class, 'edit'])->name('hospitalEdit');
    Route::get('hospitalStoreEdit',[HospitalController::class, 'index'])->name('hospitalStoreEdit');
    Route::post('hospitalStoreEdit',[HospitalController::class, 'storeEdit'])->name('hospitalStoreEdit');
    Route::post('hospitalAdd',[HospitalController::class, 'store'])->name('hospitalAdd');
    Route::get('getIndexAppointment',[HospitalController::class, 'getIndex'])->name("getIndexAppointment");
    Route::get('livesearchAppointment', [HospitalController::class, 'livesearchAppointment'])->name('livesearchAppointment');
    Route::get('appointmentCome', [HospitalController::class, 'appointmentCome'])->name('appointmentCome');
    Route::get('appointmentCancel', [HospitalController::class, 'appointmentCancel'])->name('appointmentCancel');

    Route::get('accounting',[AccountingController::class, 'index'])->name('accounting');
    Route::get('getIndexAccounting',[AccountingController::class, 'getIndexAccounting'])->name("getIndexAccounting");

    Route::post('deletePendingRequest', [CardsController::class, 'deletePendingRequest'])->name('deletePendingRequest');
    Route::post('AcceptePendingRequest', [CardsController::class, 'AcceptePendingRequest'])->name('AcceptePendingRequest');
    Route::post('EditPendingRequest', [CardsController::class, 'EditPendingRequest'])->name('EditPendingRequest');
    
    Route::post('deleteCardsMobile', [CardsController::class, 'deleteCardsMobile'])->name('deleteCardsMobile');
    Route::post('AccepteCardsMobile', [CardsController::class, 'AccepteCardsMobile'])->name('AccepteCardsMobile');
    Route::post('EditCardsMobile', [CardsController::class, 'EditCardsMobile'])->name('EditCardsMobile');

    Route::get('dashboard_phone',[PhoneController::class, 'dashboard_phone'])->name('dashboard_phone');
    Route::get('sort_phone',[PhoneController::class, 'sort_phone'])->name('sort_phone');
    Route::get('contact_phone',[PhoneController::class, 'contact_phone'])->name('contact_phone');
    Route::get('accept_offer',[PhoneController::class, 'accept_offer'])->name('accept_offer');
    Route::get('reject_offer',[PhoneController::class, 'reject_offer'])->name('reject_offer');
    Route::get('follow_up',[PhoneController::class, 'follow_up'])->name('follow_up');
    Route::get('busy',[PhoneController::class, 'busy'])->name('busy');
    Route::get('new_phone',[PhoneController::class, 'new_phone'])->name('new_phone');
 });

// عامة عن قصد: رمز QR المطبوع على البطاقة يفتح هذه الصفحة
Route::get('show/{id}', [FormRegistrationController::class, 'showfile'])->name('show');

// أدوات داخلية (استيراد، واتساب، طباعة) — تتطلب تسجيل الدخول
Route::group(['middleware' => ['auth', 'verified']], function () {
    Route::get('link', function () {
        Artisan::call('storage:link');
        return "yes link";
    });

    Route::get('document/{id}', [FormRegistrationController::class, 'document'])->name('document');
    Route::get('card',[FormRegistrationController::class, 'saved'])->name('card');
    Route::get('hospitalPrint',[HospitalController::class, 'hospitalPrint'])->name('hospitalPrint');
    Route::get('car_check',[DashboardController::class, 'car_check'])->name('car_check');
    Route::get('image',[DashboardController::class, 'image'])->name('image');
    Route::post('/extract-phones', [DashboardController::class, 'extractPhonesFromImage'])->name('extract-phones');

    // صفحة التحقق من أرقام الواتساب
    Route::get('whatsapp-checker', function () {
       return view('whatsapp-checker');
    })->name('whatsapp-checker');

    Route::get('whatsapp-system', function () {
       return view('index-whatsapp');
    })->name('whatsapp-system');

    // صفحة استيراد الأرقام
    Route::get('import-numbers', function () {
       return view('import-numbers');
    })->name('import-numbers');

    // صفحة استيراد وفلترة متقدمة
    Route::get('import-filter-check', function () {
       return view('import-filter-check-v2');
    })->name('import-filter-check');

    // صفحة استيراد مباشر إلى data_cv
    Route::get('import-data-cv-direct', function () {
       return view('import-data-cv-direct');
    })->name('import-data-cv-direct');

    // صفحة استيراد مقسم
    Route::get('import-data-cv-split', function () {
       return view('import-data-cv-split');
    })->name('import-data-cv-split');

    // صفحة استيراد مباشر بسيط (POST عادي)
    Route::get('import-data-cv-simple', function () {
       return view('import-data-cv-simple');
    })->name('import-data-cv-simple');

    Route::post('import-data-cv-simple', [App\Http\Controllers\ImportController::class, 'importToDataCvSimple'])->name('import-data-cv-simple.post');

    // صفحة إدارة data_cv (مدمجة - استيراد + عرض + إدارة)
    Route::match(['get', 'post'], 'data-cv-manage', [App\Http\Controllers\ImportController::class, 'manageDataCv'])->name('data-cv-manage');
    Route::get('data-cv-moved', [App\Http\Controllers\ImportController::class, 'showMovedData'])->name('data-cv-moved');

    // صفحة إدارة Queue Worker
    Route::get('queue-manage', [App\Http\Controllers\QueueController::class, 'index'])->name('queue-manage');

    // الصفحة الرئيسية - توجيه تلقائي
    Route::get('whatsapp', function () {
       return view('index-whatsapp');
    })->name('whatsapp-index');
});

require __DIR__.'/auth.php';
