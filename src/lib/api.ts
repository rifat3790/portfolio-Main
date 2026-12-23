import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { isAuthenticated } from './auth';
import dbConnect from './db';

/** A problem the person using the admin can fix; the message is shown to them. */
export class UserError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

type Handler<C> = (req: NextRequest, ctx: C) => Promise<unknown>;

/** Wraps an admin route: checks the login, connects to MongoDB and turns errors into JSON. */
export function adminRoute<C = unknown>(handler: Handler<C>) {
  return async (req: NextRequest, ctx: C) => {
    if (!isAuthenticated(req)) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
    try {
      await dbConnect();
      return NextResponse.json(await handler(req, ctx));
    } catch (error) {
      if (error instanceof UserError) return NextResponse.json({ error: error.message }, { status: error.status });
      if (error instanceof mongoose.Error.ValidationError) {
        return NextResponse.json({ error: Object.values(error.errors).map((e) => e.message).join(' ') }, { status: 400 });
      }
      console.error(`${req.method} ${req.nextUrl.pathname}`, error);
      return NextResponse.json({ error: 'The server could not finish this. Try again.' }, { status: 500 });
    }
  };
}
