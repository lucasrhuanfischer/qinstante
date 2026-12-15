import { Radio as AntdRadio, RadioProps as AntdRadioProps } from 'antd';
import { cn } from '@/shared/utils/helpers/cn';

export interface RadioProps extends AntdRadioProps {
    label?: React.ReactNode;
}

export function Radio({ label, className, children, ...props }: RadioProps) {
    return (
        <AntdRadio
            className={cn(
                'items-start text-sm text-matte-black dark:text-snow-white',
                '[&_.ant-radio:not(.ant-radio-checked)_.ant-radio-inner]:border-gray-500 dark:[&_.ant-radio:not(.ant-radio-checked)_.ant-radio-inner]:border-gray-400',
                className,
            )}
            {...props}
        >
            {label ?? children}
        </AntdRadio>
    );
}
