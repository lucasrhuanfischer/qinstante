import { Ref } from 'react';
import { cn } from '@/shared/utils/helpers/cn';

export interface RadioChipsProps<Value extends string> {
    name: string;
    label: string;
    options: { value: Value; label: string }[];
    value?: Value;
    onChange: (value: Value) => void;
    required?: boolean;
    hideLabel?: boolean;
    error?: { message?: string };
    ref?: Ref<HTMLInputElement>;
}

export function RadioChips<Value extends string>({
    name,
    label,
    options,
    value,
    onChange,
    required,
    hideLabel,
    error,
    ref,
}: RadioChipsProps<Value>) {
    const errorId = `${name}-error`;

    return (
        <fieldset aria-describedby={error ? errorId : undefined}>
            <legend
                className={cn(
                    'mb-1.5 text-sm font-medium text-matte-black dark:text-snow-white',
                    hideLabel && 'sr-only',
                )}
            >
                {label} {required && <span className="text-error-500">*</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
                {options.map((option, index) => (
                    <label
                        key={option.value}
                        className={cn(
                            'flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold transition-colors',
                            'border-soft-gold/50 text-matte-black hover:border-soft-gold dark:border-soft-gold-dark/60 dark:text-snow-white',
                            'has-checked:border-matte-black has-checked:bg-matte-black has-checked:text-snow-white',
                            'dark:has-checked:border-snow-white dark:has-checked:bg-snow-white dark:has-checked:text-matte-black',
                            'has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-soft-gold',
                        )}
                    >
                        <input
                            ref={index === 0 ? ref : undefined}
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={value === option.value}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        {option.label}
                    </label>
                ))}
            </div>
            {error?.message && (
                <p
                    id={errorId}
                    role="alert"
                    className="mt-2 text-sm font-medium text-error-600 dark:text-error-400"
                >
                    {error.message}
                </p>
            )}
        </fieldset>
    );
}
