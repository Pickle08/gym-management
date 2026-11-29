<?php

namespace App\Http\Requests\Coaching;

use App\Services\SessionService;
use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;

class PtSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'workout_split' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];

        // jadwal berulang hanya saat membuat
        if ($this->isMethod('POST')) {
            $rules['repeat_weeks'] = ['nullable', 'integer', 'between:1,12'];
        }

        return $rules;
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $start = Carbon::parse("{$this->date} {$this->start_time}");
            $end = Carbon::parse("{$this->date} {$this->end_time}");

            if ($start->lte(now())) {
                $validator->errors()->add('start_time', 'Sesi tidak boleh dijadwalkan di waktu yang sudah lewat.');
            }

            $minutes = $start->diffInMinutes($end);

            if ($minutes < SessionService::MIN_MINUTES || $minutes > SessionService::MAX_MINUTES) {
                $validator->errors()->add('end_time', 'Durasi sesi harus antara 15 menit dan 4 jam.');
            }
        });
    }
}
