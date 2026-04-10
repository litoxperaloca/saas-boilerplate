import { NextResponse } from 'next/server';
import type { ValidationIssue } from '@/lib/api/schemas';

export const invalidRequestResponse = (issues: ValidationIssue[]) =>
  NextResponse.json(
    {
      error: 'Invalid request',
      issues,
    },
    { status: 400 },
  );
