<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\PtSession;
use App\Models\TrainingProgram;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class SessionService
{
    public const MIN_MINUTES = 15;
    public const MAX_MINUTES = 240;

    /**
     * Membuat 1 sesi, atau beberapa sesi mingguan di slot yang sama (repeat_weeks).
     * All-or-nothing: kalau satu saja bermasalah, tidak ada yang dibuat.
     */
    public function create(TrainingProgram $program, array $data, User $by): Collection
    {
        $this->assertProgramOpen($program);

        $weeks = (int) ($data['repeat_weeks'] ?? 1);

        return DB::transaction(function () use ($program, $data, $by, $weeks) {
            $this->lockTrainer($program->trainer_id);

            $slots = [];
            for ($i = 0; $i < $weeks; $i++) {
                $slots[] = $this->slot(Carbon::parse($data['date'])->addWeeks($i), $data['start_time'], $data['end_time']);
            }

            $problems = [];
            foreach ($slots as [$start, $end]) {
                if ($problem = $this->problemFor($program, $start, $end)) {
                    $problems[] = $problem;
                }
            }

            if ($problems) {
                throw new BusinessRuleException($this->describe($problems));
            }

            return collect($slots)->map(fn($slot) => PtSession::create([
                'training_program_id' => $program->id,
                'trainer_id' => $program->trainer_id,
                'starts_at' => $slot[0],
                'ends_at' => $slot[1],
                'status' => PtSession::STATUS_SCHEDULED,
                'workout_split' => $data['workout_split'] ?? null,
                'notes' => $data['notes'] ?? null,
                'created_by' => $by->id,
            ]));
        });
    }

    public function update(PtSession $session, array $data): PtSession
    {
        return DB::transaction(function () use ($session, $data) {
            $this->lockTrainer($session->trainer_id);

            $session = PtSession::with('program')->whereKey($session->id)->lockForUpdate()->firstOrFail();

            $this->assertProgramOpen($session->program);

            if ($session->status !== PtSession::STATUS_SCHEDULED) {
                throw new BusinessRuleException('Hanya sesi yang masih terjadwal yang bisa diubah.');
            }

            [$start, $end] = $this->slot(Carbon::parse($data['date']), $data['start_time'], $data['end_time']);

            if ($problem = $this->problemFor($session->program, $start, $end, $session->id)) {
                throw new BusinessRuleException($problem . '.');
            }

            $session->update([
                'starts_at' => $start,
                'ends_at' => $end,
                'workout_split' => $data['workout_split'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            return $session;
        });
    }

    public function markAttendance(PtSession $session, string $status): PtSession
    {
        if ($session->status === PtSession::STATUS_CANCELLED) {
            throw new BusinessRuleException('Sesi yang dibatalkan tidak bisa ditandai.');
        }

        if ($session->starts_at->gt(now())) {
            throw new BusinessRuleException('Sesi belum dimulai, kehadiran belum bisa ditandai.');
        }

        $session->update(['status' => $status]);

        return $session;
    }

    public function cancel(PtSession $session): PtSession
    {
        // update bersyarat = atomic, dua klik bersamaan nggak bisa dua-duanya sukses
        $affected = PtSession::whereKey($session->id)
            ->where('status', PtSession::STATUS_SCHEDULED)
            ->update(['status' => PtSession::STATUS_CANCELLED]);

        if (!$affected) {
            throw new BusinessRuleException('Hanya sesi yang masih terjadwal yang bisa dibatalkan.');
        }

        return $session->refresh();
    }

    // Satu-satunya tempat aturan jadwal. Cek bentrok dengan kelas (class_schedules) nanti ditambah di sini.
    private function problemFor(TrainingProgram $program, Carbon $start, Carbon $end, ?int $ignoreId = null): ?string
    {
        $label = $start->format('d M Y H:i') . '–' . $end->format('H:i');
        $day = $start->copy()->startOfDay();

        if ($day->lt($program->start_date) || $day->gt($program->end_date)) {
            return "{$label}: di luar periode program ({$program->start_date->format('d M Y')} – {$program->end_date->format('d M Y')})";
        }

        $clash = PtSession::where('trainer_id', $program->trainer_id)
            ->where('status', '!=', PtSession::STATUS_CANCELLED)
            ->when($ignoreId, fn($q) => $q->where('id', '!=', $ignoreId))
            ->where('starts_at', '<', $end)
            ->where('ends_at', '>', $start)
            ->first();

        if ($clash) {
            return "{$label}: bentrok dengan sesi lain trainer ({$clash->starts_at->format('H:i')}–{$clash->ends_at->format('H:i')})";
        }

        return null;
    }

    // Serialisasi penulisan jadwal per trainer
    private function lockTrainer(int $trainerId): void
    {
        User::whereKey($trainerId)->lockForUpdate()->first();
    }

    private function slot(Carbon $date, string $startTime, string $endTime): array
    {
        return [
            $date->copy()->setTimeFromTimeString($startTime),
            $date->copy()->setTimeFromTimeString($endTime),
        ];
    }

    private function describe(array $problems): string
    {
        $text = 'Jadwal tidak bisa dibuat. ' . implode('; ', array_slice($problems, 0, 5)) . '.';

        if (count($problems) > 5) {
            $text .= ' (+' . (count($problems) - 5) . ' lainnya)';
        }

        return $text;
    }

    private function assertProgramOpen(TrainingProgram $program): void
    {
        if ($program->status !== TrainingProgram::STATUS_ACTIVE) {
            throw new BusinessRuleException('Program sudah selesai atau dibatalkan, jadwal tidak bisa diubah.');
        }
    }
}
