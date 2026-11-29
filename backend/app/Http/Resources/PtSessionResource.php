<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PtSessionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'training_program_id' => $this->training_program_id,
            'member' => $this->whenLoaded('program', function () {
                $m = $this->program->member;

                return $m ? ['id' => $m->id, 'member_code' => $m->member_code, 'name' => $m->name] : null;
            }),
            'trainer' => $this->whenLoaded('trainer', fn() => [
                'id' => $this->trainer->id,
                'name' => $this->trainer->name,
            ]),
            'date' => $this->starts_at->toDateString(),
            'start_time' => $this->starts_at->format('H:i'),
            'end_time' => $this->ends_at->format('H:i'),
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'status' => $this->status,
            'workout_split' => $this->workout_split,
            'notes' => $this->notes,
        ];
    }
}
