import { RadioChips, RadioChipsProps } from '@/shared/components/form/radioChips';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';

interface HookFormRadioChipsProps<T extends FieldValues>
    extends Pick<RadioChipsProps<string>, 'label' | 'options' | 'required'> {
    control?: Control<T>;
    name: Path<T>;
}

export function HookFormRadioChips<T extends FieldValues>({
    control,
    name,
    ...props
}: HookFormRadioChipsProps<T>): React.ReactElement {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <RadioChips
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error}
                    {...props}
                />
            )}
        />
    );
}
