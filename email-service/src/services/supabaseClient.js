const { createClient } = require('@supabase/supabase-js');
const { createLogger } = require('@skipper/observability');

const logger = createLogger('email-service');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  logger.warn('Supabase credentials not configured - email logging will not work');
}

const supabase =
  supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : null;

module.exports = { supabase };
