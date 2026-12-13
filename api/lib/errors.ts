export type ValidationDetails = {
    formErrors: string[],
    fieldErrors: Record<string, string[]>
}

export class AppError extends Error {
    statusCode: number;
    code: string;

    constructor(statusCode: number, code: string, message: string) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
    }
}

export class NotFoundError extends AppError {
   constructor(message = 'Resource not found') {
        super(404, 'NOT_FOUND', message);
        this.name = 'NotFoundError';
    }
}

export class ValidationError extends AppError {
    details: ValidationDetails;

    constructor(details: ValidationDetails, message = 'Invalide request data') {
        super(400, 'VALIDATION_ERROR', message);
        this.name = 'ValidationError';
        this.details = details
    }
}