<?php

/*
| صلاحيات أنواع المستخدمين المقيّدة في لوحة ERP.
| النوع المذكور هنا يُمنع من كل صفحة لا يطابق اسمها أحد الأنماط (الرفض هو الأصل).
| الأنواع غير المذكورة تعمل كما كانت.
*/
return [
    'erp_entry' => [
        // إدخال البطاقات وعقودها (بلا حذف أو استعادة)
        'erp.subscriptions.index',
        'erp.subscriptions.check-card-number',
        'erp.subscriptions.store',
        'erp.subscriptions.update',
        'erp.subscriptions.show',
        'erp.subscriptions.contract.*',
        // طلبات البطاقات من المساعد (عرض فقط)
        'erp.card-requests.index',
        // المواعيد وطلبات الحجز (بلا حذف أو استعادة)
        'erp.appointments.index',
        'erp.appointments.upcoming',
        'erp.appointments.create',
        'erp.appointments.store',
        'erp.appointments.cancel',
        'erp.appointments.attendance',
        'erp.appointment-requests.*',
        // الحساب
        'logout',
        'profile.*',
        'password.*',
        'verification.*',
    ],
];
