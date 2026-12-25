export const maxDuration = 30;
import { proxyScienceRequest } from './_proxy.js';

export default async function handler(req: any, res: any) {
  return proxyScienceRequest(req, res, '/api/science/soil-profiles', 'GET');
}
