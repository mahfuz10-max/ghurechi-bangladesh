import { handle } from '../../server/supabase.js'
export default (req) => handle(req, process.env)
export const config = { path: '/api/contributions' }
