<?php

namespace App\Services\Appointment;

use App\Models\Appointment;
use App\Services\BaseService;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ErpAppointmentReportService extends BaseService
{
    /**
     * @return array{rows: Collection<int, array<string, mixed>>, summary: array{total: int, completed: int, pending: int, cancelled: int}, filters: array<string, mixed>}
     */
    public function report(
        ?string $from = null,
        ?string $to = null,
        ?string $source = null,
        bool $hideCompleted = false,
        bool $trashed = false
    ): array
    {
        $from = $from ?: now()->startOfMonth()->toDateString();
        $to = $to ?: now()->endOfMonth()->toDateString();

        $query = Appointment::query()
            ->when($trashed, fn ($q) => $q->onlyTrashed())
            ->with(['user', 'profile'])
            ->whereDate('start', '>=', $from)
            ->whereDate('start', '<=', $to);

        if ($source) {
            $query->where('source', $source);
        }

        if ($hideCompleted) {
            $query->whereNull('cancelled_at');
            $query->where('is_come', '!=', 2);
        }

        // Newest appointments are always shown first.
        $appointments = $query->orderByDesc('start')->get();
        $rows = $appointments->map(fn (Appointment $a) => $this->mapRow($a));

        // الملغي لا يدخل في العدّ
        $counted = $appointments->whereNull('cancelled_at');
        $completed = $counted->where('is_come', 2)->count();

        return [
            'rows' => $rows,
            'summary' => [
                'total' => $counted->count(),
                'completed' => $completed,
                'pending' => $counted->where('is_come', 0)->count(),
                'cancelled' => $appointments->count() - $counted->count(),
            ],
            'filters' => [
                'from' => $from,
                'to' => $to,
                'source' => $source,
                'hide_completed' => $hideCompleted,
                'trashed' => $trashed,
            ],
        ];
    }

    public function export(
        ?string $from = null,
        ?string $to = null,
        ?string $source = null,
        bool $hideCompleted = false
    ): StreamedResponse
    {
        $data = $this->report($from, $to, $source, $hideCompleted);

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('المواعيد');

        $headers = [
            'البداية',
            'النهاية',
            'رقم البطاقة',
            'اسم المشترك',
            'الطبيب',
            'حضر',
            'المصدر',
            'الحاجز',
        ];

        foreach ($headers as $col => $label) {
            $sheet->setCellValue([$col + 1, 1], $label);
        }

        $rowNum = 2;
        foreach ($data['rows'] as $row) {
            $sheet->setCellValue([1, $rowNum], $row['start']);
            $sheet->setCellValue([2, $rowNum], $row['end']);
            $sheet->setCellValue([3, $rowNum], $row['card_id']);
            $sheet->setCellValue([4, $rowNum], $row['profile_name']);
            $sheet->setCellValue([5, $rowNum], $row['doctor']);
            $sheet->setCellValue([6, $rowNum], $row['status_label']);
            $sheet->setCellValue([7, $rowNum], $row['source']);
            $sheet->setCellValue([8, $rowNum], $row['booker']);
            $rowNum++;
        }

        $filename = sprintf(
            'appointments-report-%s-to-%s.xlsx',
            $data['filters']['from'],
            $data['filters']['to']
        );

        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function mapRow(Appointment $appointment): array
    {
        $profileName = trim(
            ($appointment->profile?->name ?? '')
            .' '
            .($appointment->profile?->family_name ?? '')
        );

        return [
            'id' => $appointment->id,
            'start' => $appointment->start ? (string) $appointment->start : '—',
            'end' => $appointment->end ? (string) $appointment->end : '—',
            'card_id' => $appointment->card_id ?: '—',
            'profile_name' => $profileName !== '' ? $profileName : ($appointment->guest_name ?: '—'),
            'doctor' => $this->parseDoctor($appointment->note),
            'is_come' => (int) $appointment->is_come,
            'status_label' => $appointment->cancelled_at ? 'ملغي' : $this->statusLabel((int) $appointment->is_come),
            'cancelled' => (bool) $appointment->cancelled_at,
            'source' => $appointment->source ?: '—',
            'booker' => $appointment->user?->name ?: '—',
        ];
    }

    private function statusLabel(int $status): string
    {
        return match ($status) {
            2 => 'مكتمل',
            1 => 'حضر',
            default => 'بانتظار الموعد',
        };
    }

    public function parseDoctor(?string $note): string
    {
        if (! $note) {
            return '—';
        }

        if (preg_match('/^الطبيب:\s*(.+?)(?:\s*\||$)/u', $note, $matches)) {
            $doctor = trim($matches[1]);

            return $doctor !== '' ? $doctor : '—';
        }

        return '—';
    }
}
