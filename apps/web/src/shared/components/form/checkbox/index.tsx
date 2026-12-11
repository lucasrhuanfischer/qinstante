import { Checkbox as AntdCheckbox, CheckboxProps as AntdCheckboxProps } from 'antd';
import { cn } from '@/shared/utils/helpers/cn';

export interface CheckboxProps extends AntdCheckboxProps {
    label?: React.ReactNode;
    error?: { message?: string };
}

export function Checkbox({ label, error, className, children, ...props }: CheckboxProps) {
    return (
        <div className="flex flex-col gap-1">
            <AntdCheckbox
                className={cn(
                    'items-start text-sm text-matte-black dark:text-snow-white',
                    '[&_.ant-checkbox:not(.ant-checkbox-checked)_.ant-checkbox-inner]:border-gray-500 dark:[&_.ant-checkbox:not(.ant-checkbox-checked)_.ant-checkbox-inner]:border-gray-400',
                    error &&
                        '[&_.ant-checkbox-inner]:!border-error-500 dark:[&_.ant-checkbox-inner]:!border-error-500',
                    className,
                )}
                {...props}
            >
                {label ?? children}
            </AntdCheckbox>

            {error?.message && (
                <span role="alert" className="text-xs font-medium text-error-500 dark:text-error-400">
                    {error.message}
                </span>
            )}
        </div>
    );
}
