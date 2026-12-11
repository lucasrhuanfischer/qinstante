import { Checkbox, CheckboxProps } from '@/shared/components/form/checkbox';
import { Control, Controller, ControllerProps, FieldValues, Path } from 'react-hook-form';

interface HookFormCheckboxProps<T extends FieldValues> extends Omit<CheckboxProps, 'checked' | 'onChange'> {
    name: Path<T>;
    control?: Control<T>;
    controllerProps?: Omit<ControllerProps<T>, 'name' | 'control' | 'render'>;
}

export function HookFormCheckbox<T extends FieldValues>({
    control,
    name,
    controllerProps,
    ...props
}: HookFormCheckboxProps<T>): React.ReactElement {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <Checkbox
                    name={field.name}
                    checked={Boolean(field.value)}
                    onChange={e => field.onChange(e.target.checked)}
                    onBlur={field.onBlur}
                    error={fieldState.error}
                    {...props}
                />
            )}
            {...controllerProps}
        />
    );
}
