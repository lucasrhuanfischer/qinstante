import { Radio, RadioProps } from '@/shared/components/form/radio';
import { Control, Controller, ControllerProps, FieldValues, Path } from 'react-hook-form';

interface HookFormRadioProps<T extends FieldValues> extends Omit<RadioProps, 'checked' | 'onChange' | 'value'> {
    name: Path<T>;
    value: unknown;
    control?: Control<T>;
    controllerProps?: Omit<ControllerProps<T>, 'name' | 'control' | 'render'>;
}

export function HookFormRadio<T extends FieldValues>({
    control,
    name,
    value,
    controllerProps,
    ...props
}: HookFormRadioProps<T>): React.ReactElement {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field }) => (
                <Radio
                    name={field.name}
                    checked={field.value === value}
                    onChange={e => e.target.checked && field.onChange(value)}
                    onBlur={field.onBlur}
                    {...props}
                />
            )}
            {...controllerProps}
        />
    );
}
