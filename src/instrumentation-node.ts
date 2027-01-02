// Background jobs: keep the "unpaid documents are deleted within 24 hours"
// promise (at startup, then hourly), and finish stuck paid faxes (every minute).
import { purgeAbandonedDrafts, sweepStuck } from "./lib/lifecycle";

const run = () =>
  void purgeAbandonedDrafts()
    .then((count) => count && console.log(`deleted ${count} unpaid document(s)`))
    .catch((err) => console.error("unpaid document cleanup failed", err));

run();
setInterval(run, 60 * 60 * 1000).unref();

const sweep = () => void sweepStuck().catch((err) => console.error("stuck fax sweep failed", err));
setTimeout(sweep, 15 * 1000).unref();
setInterval(sweep, 60 * 1000).unref();
