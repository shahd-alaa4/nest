import { registerDecorator, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";
import { ValidationOptions } from 'class-validator/types/decorator/ValidationOptions';


@ValidatorConstraint({ name: 'CheckGte', async: false })
export class CheckGte implements ValidatorConstraintInterface {
    validate(value: number, args: ValidationArguments) {
        return !(value < args.object[args.constraints[0]])
    }

    defaultMessage(ValidationArguments?: ValidationArguments): string {
        return `Cannot accept ${ValidationArguments?.property} to be less than ${ValidationArguments?.constraints[0]}`;
    }
}



export function IsGte<T = any>(constraints: string[] = [], validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            constraints,
            validator: CheckGte,
        });
    };
}