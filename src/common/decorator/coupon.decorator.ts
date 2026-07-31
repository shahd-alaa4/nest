import { registerDecorator, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";
import { ValidationOptions } from './../../../node_modules/class-validator/types/decorator/ValidationOptions.d';
import { CouponEnum } from "../enums";


@ValidatorConstraint({ name: 'CouponDiscount', async: false })
export class CouponDiscount implements ValidatorConstraintInterface {
    validate(value: number, args: ValidationArguments) {
        if (args.object['type'] as CouponEnum == CouponEnum.PERCENTAGE && value > 100) {
            return false
        }

        return true

    }

    defaultMessage(ValidationArguments?: ValidationArguments): string {
        return `we cannot accept ${ValidationArguments?.property} to be exceed 100%`;
    }
}



export function IsValidDiscount(constraints: string[] = [], validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            constraints,
            validator: CouponDiscount,
        });
    };
}


@ValidatorConstraint({ name: 'DateGreaterThanNow', async: false })
export class DateGreaterThanNow implements ValidatorConstraintInterface {
    validate(value: Date, args: ValidationArguments) {
        return new Date(value).getTime() > Date.now()
    }

    defaultMessage(ValidationArguments?: ValidationArguments): string {
        return `we cannot accept ${ValidationArguments?.property} to be lower now`;
    }
}



export function IsDateGteNow(constraints: string[] = [], validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            constraints,
            validator: DateGreaterThanNow,
        });
    };
}

@ValidatorConstraint({ name: 'DateRange', async: false })
export class DateRange implements ValidatorConstraintInterface {
    validate(value: Date, args: ValidationArguments) {
        return new Date(value).getTime() > new Date(args.object[args.constraints[0]]).getTime()
    }

    defaultMessage(ValidationArguments?: ValidationArguments): string {
        return `we cannot accept ${ValidationArguments?.property} to be lower than ${ValidationArguments?.constraints[0]}`;
    }
}



export function IsDateGte(constraints: string[] = [], validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            constraints,
            validator: DateRange,
        });
    };
}