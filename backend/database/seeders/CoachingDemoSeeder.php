<?php

namespace Database\Seeders;

use App\Models\Member;
use App\Models\TrainingProgram;
use App\Models\User;
use App\Services\CoachingService;
use Illuminate\Database\Seeder;
use App\Services\ProgressService;
use App\Models\PtSession;
use App\Services\SessionService;

class CoachingDemoSeeder extends Seeder
{
    public function run(CoachingService $coaching, ProgressService $progress, SessionService $sessions): void
    {
        $staff = User::where('email', 'staff@gym.test')->firstOrFail();
        $t1 = User::where('email', 'trainer@gym.test')->firstOrFail();
        $t2 = User::where('email', 'trainer2@gym.test')->firstOrFail();

        $members = Member::whereHas('memberships', fn($q) => $q->active())->orderBy('id')->take(6)->get();

        if ($members->count() < 6) {
            $this->command?->warn('Member aktif kurang dari 6, coaching demo dilewati.');
            return;
        }

        $scenarios = [
            [
                'trainer' => $t1,
                'goal' => 'cutting',
                'height' => 172,
                'weight' => 82.5,
                'target' => 75,
                'activity' => 'moderate',
                'days' => ['mon', 'wed', 'fri'],
                'notes' => 'Cedera bahu kanan, sudah pulih',
                'outcome' => 'accept',
                'weeks' => 12,
                'nutrition' => [2000, 160, 200, 62],
                'ago' => 6,
                'rate' => -0.5,
                'bf' => 24.0,
                'bf_rate' => -0.3,
                'slot' => ['mon', '07:00', '08:00']
            ],
            [
                'trainer' => $t1,
                'goal' => 'bulking',
                'height' => 178,
                'weight' => 64,
                'target' => 72,
                'activity' => 'light',
                'days' => ['tue', 'thu', 'sat'],
                'notes' => null,
                'outcome' => 'accept',
                'weeks' => 16,
                'nutrition' => [3000, 180, 380, 90],
                'ago' => 4,
                'rate' => 0.4,
                'bf' => 14.0,
                'bf_rate' => 0.1,
                'slot' => ['tue', '18:00', '19:00']
            ],
            [
                'trainer' => $t2,
                'goal' => 'recomposition',
                'height' => 165,
                'weight' => 70,
                'target' => 66,
                'activity' => 'active',
                'days' => ['mon', 'tue', 'thu'],
                'notes' => 'Nyeri lutut kiri saat squat dalam',
                'outcome' => 'accept',
                'weeks' => 8,
                'nutrition' => [2400, 190, 250, 70],
                'ago' => 3,
                'rate' => -0.2,
                'bf' => 26.0,
                'bf_rate' => -0.4,
                'slot' => ['wed', '17:00', '18:00']
            ],
            [
                'trainer' => $t1,
                'goal' => 'endurance',
                'height' => 170,
                'weight' => 68,
                'target' => null,
                'activity' => 'moderate',
                'days' => ['sat', 'sun'],
                'notes' => null,
                'outcome' => 'pending'
            ],
            [
                'trainer' => $t2,
                'goal' => 'cutting',
                'height' => 160,
                'weight' => 74,
                'target' => 65,
                'activity' => 'sedentary',
                'days' => ['wed'],
                'notes' => null,
                'outcome' => 'reject',
                'reason' => 'Jadwal penuh sampai akhir bulan'
            ],
            [
                'trainer' => $t2,
                'goal' => 'bulking',
                'height' => 181,
                'weight' => 70,
                'target' => 78,
                'activity' => 'moderate',
                'days' => ['fri'],
                'notes' => null,
                'outcome' => 'accept',
                'weeks' => 4,
                'nutrition' => [2800, 170, 350, 85],
                'close' => true,
                'ago' => 5,
                'rate' => 0.5,
                'bf' => null,
                'bf_rate' => 0,
                'slot' => ['fri', '08:00', '09:00']
            ],
        ];

        foreach ($scenarios as $i => $s) {
            $request = $coaching->createRequest([
                'member_id' => $members[$i]->id,
                'trainer_id' => $s['trainer']->id,
                'goal_type' => $s['goal'],
                'height_cm' => $s['height'],
                'initial_weight_kg' => $s['weight'],
                'target_weight_kg' => $s['target'],
                'activity_level' => $s['activity'],
                'medical_notes' => $s['notes'],
                'preferred_days' => $s['days'],
            ], $staff);

            if ($s['outcome'] === 'pending') {
                continue;
            }

            if ($s['outcome'] === 'reject') {
                $coaching->respond($request, ['action' => 'reject', 'reject_reason' => $s['reason']]);
                continue;
            }

            $coaching->respond($request, [
                'action' => 'accept',
                'duration_weeks' => $s['weeks'],
                'start_date' => today()->subWeeks($s['ago'])->toDateString(),
            ]);
            $program = TrainingProgram::where('coaching_request_id', $request->id)->firstOrFail();

            [$kcal, $protein, $carbs, $fats] = $s['nutrition'];
            $coaching->updateNutrition($program, [
                'daily_calories' => $kcal,
                'protein_g' => $protein,
                'carbs_g' => $carbs,
                'fats_g' => $fats,
                'diet_guidelines' => 'Protein di setiap makan, air minimal 2,5 liter per hari.',
            ]);

            for ($w = 0; ; $w++) {
                $date = $program->start_date->copy()->addWeeks($w);

                if ($date->gt(today()) || $date->gt($program->end_date)) {
                    break;
                }

                $progress->create($program, [
                    'log_date' => $date->toDateString(),
                    'weight_kg' => round($s['weight'] + $s['rate'] * $w + mt_rand(-3, 3) / 10, 1),
                    'body_fat_pct' => $s['bf'] !== null ? round($s['bf'] + $s['bf_rate'] * $w, 1) : null,
                    'notes' => $w === 0 ? 'Pengukuran awal' : null,
                ], $s['trainer']);
            }

            // jadwal PT mingguan di hari/jam tetap (maks 8 minggu), lalu tandai kehadiran yang sudah lewat
            [$day, $from, $to] = $s['slot'];
            $dow = ['sun' => 0, 'mon' => 1, 'tue' => 2, 'wed' => 3, 'thu' => 4, 'fri' => 5, 'sat' => 6][$day];

            $first = $program->start_date->copy();
            while ($first->dayOfWeek !== $dow) {
                $first->addDay();
            }

            $weeks = 0;
            for ($d = $first->copy(); $d->lte($program->end_date) && $weeks < 8; $d->addWeek()) {
                $weeks++;
            }

            if ($weeks > 0) {
                $sessions->create($program, [
                    'date' => $first->toDateString(),
                    'start_time' => $from,
                    'end_time' => $to,
                    'workout_split' => ['Push', 'Pull', 'Legs'][mt_rand(0, 2)],
                    'repeat_weeks' => $weeks,
                ], $s['trainer']);
            }

            foreach (PtSession::where('training_program_id', $program->id)->where('starts_at', '<=', now())->get() as $session) {
                $sessions->markAttendance($session, mt_rand(1, 100) <= 85 ? 'attended' : 'no_show');
            }

            if (!empty($s['close'])) {
                $coaching->closeProgram($program, TrainingProgram::STATUS_COMPLETED);
            }
        }

        $this->command?->info('Coaching demo: 4 program (3 berjalan, 1 selesai), 1 pending, 1 ditolak.');
    }
}
