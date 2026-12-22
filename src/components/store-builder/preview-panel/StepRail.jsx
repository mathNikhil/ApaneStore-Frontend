import React from 'react';

// Section 1: step numbers only. Earlier steps can be revisited, which is the
// same thing the Back button does (it navigates without saving). Later steps
// are not clickable, so nobody can skip past a step's own checks.
const StepRail = ({ currentStep, totalSteps, onSelect, orientation = 'column' }) => {
    const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);
    const isRow = orientation === 'row';

    return (
        <nav
            aria-label="Builder steps"
            data-tour="step-rail"
            className={isRow ? 'flex items-center gap-1' : 'flex flex-col items-center gap-2.5'}
        >
            {steps.map((n) => {
                const current = n === currentStep;
                const done = n < currentStep;
                const size = isRow ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
                const tone = current
                    ? 'bg-[#006d2f] border-[#006d2f] text-white'
                    : done
                        ? 'bg-[#e6f4ec] border-[#25D366] text-[#006d2f] hover:brightness-95 cursor-pointer'
                        : 'bg-[#f2f4f7] border-[#bbcbb9] text-[#556067] cursor-default';
                return (
                    <button
                        key={n}
                        type="button"
                        onClick={done ? () => onSelect(n) : undefined}
                        disabled={!done}
                        aria-current={current ? 'step' : undefined}
                        aria-label={`Step ${n}${current ? ' (current)' : done ? ' (go back)' : ''}`}
                        className={`${size} rounded-full border font-bold flex items-center justify-center transition-colors disabled:opacity-100 ${tone}`}
                    >
                        {n}
                    </button>
                );
            })}
        </nav>
    );
};

export default StepRail;
