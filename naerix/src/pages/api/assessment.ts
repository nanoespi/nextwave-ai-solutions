import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleAssessment, type AssessmentEnv } from '../../worker/assessment';

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  handleAssessment(request, env as unknown as AssessmentEnv);
