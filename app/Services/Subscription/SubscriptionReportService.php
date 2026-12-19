<?php

namespace App\Services\Subscription;

use App\Models\Subscription;
use App\Services\BaseService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SubscriptionReportService extends BaseService
{
    /**
     * @return array{rows: Collection<int, array<string, mixed>>, summary: array<string, int>, filters: array{year: int, month: int, status: ?string}}
     */
    public function report(?int $year = null, ?int $month = null, ?string $status = null): array
    {
        $year = $year ?: (int) now()->year;
        $month = $month ?: (int) now()->month;

        $query = $this->baseQuery($year, $month, $status);
        $subscriptions = $query->orderByDesc('created_at')->get();

        $rows = $subscriptions->map(fn (Subscription $sub) => $this->mapRow($sub));

        $summary = [
            'total' => $subscriptions->count(),
            'pending' => $subscriptions->where('status', Subscription::STATUS_PENDING)->count(),
            'active' => $subscriptions->where('status', Subscription::STATUS_ACTIVE)->count(),
            'expired' => $subscriptions->where('status', Subscription::STATUS_EXPIRED)->count(),
            'cancelled' => $subscriptions->where('status', Subscription::STATUS_CANCELLED)->count(),
        ];

        return [
            'rows' => $rows,
            'summary' => $summary,
            'filters' => [
                'year' => $year,
                'month' => $month,
                'status' => $status,
            ],
        ];
    }

    public function export(?int $year = null, ?int $month = null, ?string $status = null): StreamedResponse
    {
        $data = $this->report($year, $month, $status);
        $year = $data['filters']['year'];
        $month = $data['filters']['month'];

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('الاشتراكات');

        $headers = [
            'رقم البطاقة',
            'الاسم',
            'الهاتف',
            'الحالة',
            'النوع',
            'تاريخ البداية',
            'تاريخ النهاية',
            'المصدر',
            'تاريخ الإنشاء',
        ];

        foreach ($headers as $col => $label) {
            $sheet->setCellValue([$col + 1, 1], $label);
        }

        $rowNum = 2;
        foreach ($data['rows'] as $row) {
            $sheet->setCellValue([1, $rowNum], $row['card_number']);
            $sheet->setCellValue([2, $rowNum], $row['name']);
            $sheet->setCellValue([3, $rowNum], $row['phone']);
            $sheet->setCellValue([4, $rowNum], $row['status_label']);
            $sheet->setCellValue([5, $rowNum], $row['type']);
            $sheet->setCellValue([6, $rowNum], $row['start_date']);
            $sheet->setCellValue([7, $rowNum], $row['end_date']);
            $sheet->setCellValue([8, $rowNum], $row['source']);
            $sheet->setCellValue([9, $rowNum], $row['created_at']);
            $rowNum++;
        }

        $filename = sprintf('subscriptions-report-%04d-%02d.xlsx', $year, $month);

        return $this->streamXlsx($spreadsheet, $filename);
    }

    private function baseQuery(int $year, int $month, ?string $status)
    {
        $query = Subscription::with(['type', 'members', 'legacyProfile', 'subscriber'])
            ->whereYear('created_at', $year)
            ->whereMonth('created_at', $month);

        if (Schema::hasColumn('subscriptions', 'deleted_at')) {
            $query->whereNull('deleted_at');
        }

        if ($status) {
            $query->where('status', $status);
        }

        return $query;
    }

    /**
     * @return array<string, mixed>
     */
    private function mapRow(Subscription $sub): array
    {
        $self = $sub->members->firstWhere('relation', 'self');
        $name = $self?->name
            ?: $sub->legacyProfile?->name
            ?: $sub->subscriber?->name
            ?: 'بدون اسم';

        $cardNumber = $sub->legacyProfile?->card_number ?: $sub->subscription_number ?: '';
        $phone = $sub->phone_number ?: $sub->legacyProfile?->phone_number ?: '';

        return [
            'id' => $sub->id,
            'card_number' => $cardNumber,
            'name' => $name,
            'phone' => $phone,
            'status' => $sub->status,
            'status_label' => $this->statusLabel($sub->status),
            'type' => $sub->type?->name_ar ?: $sub->type?->name ?: '—',
            'start_date' => optional($sub->start_date)->format('Y-m-d'),
            'end_date' => optional($sub->end_date)->format('Y-m-d'),
            'source' => $sub->source ?: '—',
            'created_at' => optional($sub->created_at)->format('Y-m-d H:i'),
        ];
    }

    private function statusLabel(?string $status): string
    {
        return match ($status) {
            Subscription::STATUS_PENDING => 'معلق',
            Subscription::STATUS_ACTIVE => 'نشط',
            Subscription::STATUS_EXPIRED => 'منتهي',
            Subscription::STATUS_CANCELLED => 'ملغي',
            default => $status ?: '—',
        };
    }

    private function streamXlsx(Spreadsheet $spreadsheet, string $filename): StreamedResponse
    {
        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
