import * as React from 'react';
import {Slot} from '@radix-ui/react-slot';
import {cva,type VariantProps} from 'class-variance-authority';
import {twMerge} from 'tailwind-merge';
const variants=cva('btn',{variants:{variant:{default:'',active:'active',icon:'icon-btn'}}});
export function Button({asChild=false,variant,className,...props}:React.ComponentProps<'button'>&VariantProps<typeof variants>&{asChild?:boolean}){
 const Comp=asChild?Slot:'button'; return <Comp className={twMerge(variants({variant}),className)} {...props}/>;
}
