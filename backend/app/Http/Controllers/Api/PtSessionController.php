<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\BusinessRuleException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Coaching\PtSessionRequest;
use App\Http\Resources\PtSessionResource;
use App\Models\PtSession;
use App\Models\TrainingProgram;
use App\Services\SessionService;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PtSessionController extends Controller
{
    use ApiResponse;

    private const WITH = ['program.member', 'trainer'];

    public function __construct(private SessionService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'program_id' => ['nullable', 'integer'],
            'trainer_id' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(['scheduled', 'attended', 'no_show', 'cancelled'])],
        ]);

        $query = PtSession::query()->visibleTo($request->user())->with(self::WITH);

        if ($request->filled('program_id')) {
            // riwayat satu program: semua sesinya, tanpa batas tanggal
            $query->where('training_program_id', $request->integer('program_id'));
        } else {
            // default: 7 hari ke depan mulai hari ini
            $from = $request->filled('from') ? Carbon::parse($request->from) : today();
            $to = $request->filled('to') ? Carbon::parse($request->to) : $from->copy()->addDays(6);

            if ($from->diffInDays($to) > 92) {
                throw new BusinessRuleException('Rentang tanggal maksimal 92 hari.');
            }

            $query->where('starts_at', '>=', $from->copy()->startOfDay())
                ->where('starts_at', '<=', $to->copy()->endOfDay());
        }

        $sessions = $query
            ->when($request->filled('trainer_id'), fn($q) => $q->where('trainer_id', $request->integer('trainer_id')))
            ->when($request->filled('status'), fn($q) => $q->where('status', $request->status))
            ->orderBy('starts_at')
            ->limit(500)
            ->get();

        return $this->success(['items' => PtSessionResource::collection($sessions)->resolve()]);
    }

    public function store(PtSessionRequest $request, int $id): JsonResponse
    {
        // di luar scope trainer = 404, bukan 403
        $program = TrainingProgram::visibleTo($request->user())->findOrFail($id);

        $sessions = $this->service->create($program, $request->validated(), $request->user());
        $sessions->each(fn($s) => $s->load(self::WITH));

        return $this->success(
            ['items' => PtSessionResource::collection($sessions)->resolve()],
            $sessions->count() . ' sesi dijadwalkan.',
            201
        );
    }

    public function update(PtSessionRequest $request, int $id): JsonResponse
    {
        $session = PtSession::visibleTo($request->user())->findOrFail($id);

        $session = $this->service->update($session, $request->validated());
        $session->load(self::WITH);

        return $this->success(new PtSessionResource($session), 'Jadwal diperbarui.');
    }

    public function attendance(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['attended', 'no_show'])]]);

        $session = PtSession::visibleTo($request->user())->findOrFail($id);

        $session = $this->service->markAttendance($session, $data['status']);
        $session->load(self::WITH);

        return $this->success(new PtSessionResource($session), 'Kehadiran sesi dicatat.');
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $session = PtSession::visibleTo($request->user())->findOrFail($id);

        $session = $this->service->cancel($session);
        $session->load(self::WITH);

        return $this->success(new PtSessionResource($session), 'Sesi dibatalkan.');
    }
}
