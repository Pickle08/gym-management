<?php

namespace Tests\Feature;

use App\Models\PtSession;
use App\Models\TrainingProgram;
use App\Models\User;
use App\Services\CoachingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesFixtures;
use Tests\TestCase;

class PtSessionTest extends TestCase
{
    use RefreshDatabase, CreatesFixtures;

    private User $staff;
    private User $trainer;
    private TrainingProgram $program;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-11-03 10:00:00'); // Selasa

        $this->staff = User::factory()->create(['role' => 'staff', 'is_active' => true]);
        $this->trainer = $this->makeTrainer();
        $this->program = $this->newProgram(); // 3 Nov - 30 Nov
    }

    private function newProgram(?User $trainer = null): TrainingProgram
    {
        $member = $this->memberWithActiveMembership($this->staff);
        $service = app(CoachingService::class);
        $request = $service->createRequest($this->coachingPayload($member, $trainer ?? $this->trainer), $this->staff);
        $service->respond($request, ['action' => 'accept', 'duration_weeks' => 4]);

        return TrainingProgram::where('coaching_request_id', $request->id)->firstOrFail();
    }

    private function makeSession(string $start, string $end, string $status = 'scheduled', ?TrainingProgram $program = null): PtSession
    {
        $program ??= $this->program;

        return PtSession::create([
            'training_program_id' => $program->id,
            'trainer_id' => $program->trainer_id,
            'starts_at' => $start,
            'ends_at' => $end,
            'status' => $status,
            'created_by' => $this->staff->id,
        ]);
    }

    private function url(?TrainingProgram $program = null): string
    {
        return '/api/programs/' . ($program ?? $this->program)->id . '/sessions';
    }

    private function payload(array $override = []): array
    {
        return array_merge(['date' => '2026-11-05', 'start_time' => '10:00', 'end_time' => '11:00'], $override);
    }

    // ---------- membuat jadwal ----------

    public function test_trainer_schedules_a_single_session(): void
    {
        $this->actAs($this->trainer)
            ->postJson($this->url(), $this->payload(['workout_split' => 'Push']))
            ->assertCreated()
            ->assertJsonPath('data.items.0.date', '2026-11-05')
            ->assertJsonPath('data.items.0.start_time', '10:00')
            ->assertJsonPath('data.items.0.end_time', '11:00')
            ->assertJsonPath('data.items.0.status', 'scheduled')
            ->assertJsonPath('data.items.0.workout_split', 'Push');

        $this->assertSame($this->trainer->id, PtSession::firstOrFail()->trainer_id);
    }

    public function test_repeat_weeks_creates_weekly_sessions(): void
    {
        $this->actAs($this->trainer)
            ->postJson($this->url(), $this->payload(['date' => '2026-11-04', 'repeat_weeks' => 4]))
            ->assertCreated();

        $dates = PtSession::orderBy('starts_at')->get()->map(fn($s) => $s->starts_at->toDateString())->all();

        $this->assertSame(['2026-11-04', '2026-11-11', '2026-11-18', '2026-11-25'], $dates);
    }

    public function test_repeat_is_all_or_nothing_when_one_week_falls_outside_the_program(): void
    {
        $res = $this->actAs($this->trainer)
            ->postJson($this->url(), $this->payload(['date' => '2026-11-24', 'repeat_weeks' => 3]))
            ->assertStatus(422);

        $this->assertStringContainsString('di luar periode program', $res->json('message'));
        $this->assertDatabaseCount('pt_sessions', 0);
    }

    public function test_overlapping_sessions_of_the_same_trainer_are_rejected(): void
    {
        $other = $this->makeTrainer();
        $b = $this->newProgram();           // trainer yang sama, member lain
        $c = $this->newProgram($other);     // trainer lain

        $this->actAs($this->trainer);
        $this->postJson($this->url(), $this->payload())->assertCreated(); // 10:00-11:00

        $res = $this->postJson($this->url($b), $this->payload(['start_time' => '10:30', 'end_time' => '11:30']))
            ->assertStatus(422);
        $this->assertStringContainsString('bentrok', $res->json('message'));

        // beruntun (11:00-12:00) boleh
        $this->postJson($this->url($b), $this->payload(['start_time' => '11:00', 'end_time' => '12:00']))->assertCreated();

        // trainer lain di jam yang sama boleh
        $this->actAs($other)->postJson($this->url($c), $this->payload())->assertCreated();
    }

    public function test_cancelled_session_frees_the_slot(): void
    {
        $b = $this->newProgram();

        $this->actAs($this->trainer);
        $id = $this->postJson($this->url(), $this->payload())->assertCreated()->json('data.items.0.id');

        $this->postJson($this->url($b), $this->payload())->assertStatus(422);

        $this->postJson("/api/pt-sessions/{$id}/cancel")->assertOk();

        $this->postJson($this->url($b), $this->payload())->assertCreated();
    }

    public function test_session_cannot_be_scheduled_in_the_past(): void
    {
        $this->actAs($this->trainer);

        $this->postJson($this->url(), $this->payload(['date' => '2026-11-03', 'start_time' => '09:00', 'end_time' => '10:00']))
            ->assertStatus(422)
            ->assertJsonValidationErrors('start_time');

        $this->postJson($this->url(), $this->payload(['date' => '2026-11-03', 'start_time' => '11:00', 'end_time' => '12:00']))
            ->assertCreated();
    }

    public function test_time_and_duration_are_validated(): void
    {
        $this->actAs($this->trainer);

        $this->postJson($this->url(), $this->payload(['start_time' => '11:00', 'end_time' => '10:00']))
            ->assertStatus(422)->assertJsonValidationErrors('end_time');
        $this->postJson($this->url(), $this->payload(['start_time' => '10:00', 'end_time' => '10:10']))
            ->assertStatus(422)->assertJsonValidationErrors('end_time');
        $this->postJson($this->url(), $this->payload(['start_time' => '08:00', 'end_time' => '13:00']))
            ->assertStatus(422)->assertJsonValidationErrors('end_time');

        $this->assertDatabaseCount('pt_sessions', 0);
    }

    public function test_date_after_program_end_is_rejected(): void
    {
        $this->actAs($this->trainer)
            ->postJson($this->url(), $this->payload(['date' => '2026-12-02']))
            ->assertStatus(422);
    }

    public function test_closed_program_rejects_new_sessions(): void
    {
        app(CoachingService::class)->closeProgram($this->program, TrainingProgram::STATUS_COMPLETED);

        $this->actAs($this->trainer)->postJson($this->url(), $this->payload())->assertStatus(422);
    }

    // ---------- mengubah jadwal ----------

    public function test_update_reschedules_and_checks_conflicts(): void
    {
        $a = $this->makeSession('2026-11-05 10:00:00', '2026-11-05 11:00:00');
        $this->makeSession('2026-11-06 10:00:00', '2026-11-06 11:00:00');

        $this->actAs($this->trainer);

        $this->putJson("/api/pt-sessions/{$a->id}", $this->payload(['date' => '2026-11-06', 'start_time' => '10:30', 'end_time' => '11:30']))
            ->assertStatus(422);

        // slot yang sama dengan dirinya sendiri bukan bentrok
        $this->putJson("/api/pt-sessions/{$a->id}", $this->payload(['notes' => 'Fokus punggung']))
            ->assertOk()
            ->assertJsonPath('data.notes', 'Fokus punggung');

        $this->putJson("/api/pt-sessions/{$a->id}", $this->payload(['date' => '2026-11-07', 'start_time' => '14:00', 'end_time' => '15:00']))
            ->assertOk()
            ->assertJsonPath('data.date', '2026-11-07')
            ->assertJsonPath('data.start_time', '14:00');
    }

    public function test_only_scheduled_sessions_can_be_edited_or_cancelled(): void
    {
        $done = $this->makeSession('2026-11-03 08:00:00', '2026-11-03 09:00:00', 'attended');

        $this->actAs($this->trainer);
        $this->putJson("/api/pt-sessions/{$done->id}", $this->payload())->assertStatus(422);
        $this->postJson("/api/pt-sessions/{$done->id}/cancel")->assertStatus(422);
    }

    public function test_cancel_session_only_once(): void
    {
        $s = $this->makeSession('2026-11-05 10:00:00', '2026-11-05 11:00:00');

        $this->actAs($this->trainer);
        $this->postJson("/api/pt-sessions/{$s->id}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->postJson("/api/pt-sessions/{$s->id}/cancel")->assertStatus(422);
    }

    // ---------- kehadiran ----------

    public function test_attendance_can_be_marked_after_start_and_corrected(): void
    {
        $s = $this->makeSession('2026-11-03 09:00:00', '2026-11-03 10:00:00'); // sudah dimulai

        $this->actAs($this->trainer);
        $this->patchJson("/api/pt-sessions/{$s->id}/attendance", ['status' => 'attended'])
            ->assertOk()->assertJsonPath('data.status', 'attended');
        $this->patchJson("/api/pt-sessions/{$s->id}/attendance", ['status' => 'no_show'])
            ->assertOk()->assertJsonPath('data.status', 'no_show');
    }

    public function test_attendance_rules(): void
    {
        $future = $this->makeSession('2026-11-05 10:00:00', '2026-11-05 11:00:00');
        $cancelled = $this->makeSession('2026-11-03 07:00:00', '2026-11-03 08:00:00', 'cancelled');
        $started = $this->makeSession('2026-11-03 09:00:00', '2026-11-03 10:00:00');

        $this->actAs($this->trainer);
        $this->patchJson("/api/pt-sessions/{$future->id}/attendance", ['status' => 'attended'])->assertStatus(422);
        $this->patchJson("/api/pt-sessions/{$cancelled->id}/attendance", ['status' => 'attended'])->assertStatus(422);
        $this->patchJson("/api/pt-sessions/{$started->id}/attendance", ['status' => 'foo'])
            ->assertStatus(422)->assertJsonValidationErrors('status');
    }

    // ---------- akses ----------

    public function test_staff_can_read_schedule_but_not_change_it(): void
    {
        $s = $this->makeSession('2026-11-05 10:00:00', '2026-11-05 11:00:00');

        $this->actAs($this->staff);
        $this->getJson('/api/pt-sessions')->assertOk()->assertJsonCount(1, 'data.items');
        $this->postJson($this->url(), $this->payload())->assertForbidden();
        $this->putJson("/api/pt-sessions/{$s->id}", $this->payload())->assertForbidden();
        $this->patchJson("/api/pt-sessions/{$s->id}/attendance", ['status' => 'attended'])->assertForbidden();
        $this->postJson("/api/pt-sessions/{$s->id}/cancel")->assertForbidden();
    }

    public function test_other_trainer_cannot_see_or_touch_sessions(): void
    {
        $s = $this->makeSession('2026-11-05 10:00:00', '2026-11-05 11:00:00');
        $other = $this->makeTrainer();

        $this->actAs($other);
        $this->postJson($this->url(), $this->payload(['date' => '2026-11-10']))->assertNotFound();
        $this->putJson("/api/pt-sessions/{$s->id}", $this->payload())->assertNotFound();
        $this->patchJson("/api/pt-sessions/{$s->id}/attendance", ['status' => 'attended'])->assertNotFound();
        $this->postJson("/api/pt-sessions/{$s->id}/cancel")->assertNotFound();
        $this->getJson('/api/pt-sessions')->assertOk()->assertJsonCount(0, 'data.items');
        $this->getJson("/api/pt-sessions?program_id={$this->program->id}")->assertOk()->assertJsonCount(0, 'data.items');

        $this->assertSame('scheduled', $s->fresh()->status);
    }

    // ---------- daftar dan filter ----------

    public function test_list_defaults_to_next_seven_days_and_supports_filters(): void
    {
        $this->makeSession('2026-11-03 14:00:00', '2026-11-03 15:00:00');
        $this->makeSession('2026-11-08 10:00:00', '2026-11-08 11:00:00');
        $this->makeSession('2026-11-20 10:00:00', '2026-11-20 11:00:00');

        $this->actAs($this->trainer);

        $this->getJson('/api/pt-sessions')->assertOk()->assertJsonCount(2, 'data.items');
        $this->getJson('/api/pt-sessions?from=2026-11-01&to=2026-11-30')->assertJsonCount(3, 'data.items');
        $this->getJson("/api/pt-sessions?program_id={$this->program->id}")->assertJsonCount(3, 'data.items');
        $this->getJson('/api/pt-sessions?from=2026-11-01&to=2026-11-30&status=cancelled')->assertJsonCount(0, 'data.items');
        $this->getJson('/api/pt-sessions?from=2026-01-01&to=2026-11-30')->assertStatus(422);
    }

    // ---------- siklus program ----------

    public function test_closing_program_cancels_future_sessions_and_frees_the_slots(): void
    {
        $past = $this->makeSession('2026-11-02 09:00:00', '2026-11-02 10:00:00', 'attended');
        $future = $this->makeSession('2026-11-05 10:00:00', '2026-11-05 11:00:00');

        app(CoachingService::class)->closeProgram($this->program, TrainingProgram::STATUS_COMPLETED);

        $this->assertSame('attended', $past->fresh()->status);   // riwayat tetap
        $this->assertSame('cancelled', $future->fresh()->status); // slot dilepas

        $b = $this->newProgram();
        $this->actAs($this->trainer)->postJson($this->url($b), $this->payload())->assertCreated();
    }
}
