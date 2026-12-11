
import type { ErrorRequestHandler } from 'express';

export const errorHandler: ErrorRequestHandler = (
    error,
    _request,
    response,
    next
) => {
    if (response.headersSent) {
        return next(error);
    }

    if (error.type === 'entity.parse.failed') {
        response.status(400).json({
            error: 'Invalid JSON request body'
        });
        return;
    }

    const duplicate = String(error.message)
        .includes('UNIQUE constraint');

    const status = error.status || (duplicate ? 409 : 500);

    const message = duplicate
        ? 'Email or event code already exists'
        : error.status
            ? error.message
            : 'Server error';

    response.status(status).json({ error: message });
};
