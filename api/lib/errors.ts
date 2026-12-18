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

export class ConflictError extends AppError {
   constructor(message = 'Resource already exists') {
        super(409, 'CONFLICT', message);
        this.name = 'ConflictError';
    }
}

export class UnauthorizedError extends AppError {
   constructor(message = 'Unauthorized user') {
        super(401, 'UNAUTHORIZED', message);
        this.name = 'UnauthorizedError';
    }
}

export class ForbiddenError extends AppError {
   constructor(message = 'Forbidden') {
        super(403, 'FORBIDDEN', message);
        this.name = 'ForbiddenError';
    }
}

export class ValidationError extends AppError {
    details: ValidationDetails;

    constructor(details: ValidationDetails, message = 'Invalid request data') {
        super(400, 'VALIDATION_ERROR', message);
        this.name = 'ValidationError';
        this.details = details
    }
}