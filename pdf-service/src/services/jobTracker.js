// Einfacher In-Memory Job Tracker
const MAX_JOBS = 50;

const jobs = [];

const jobTracker = {
  // Job starten
  start(invoiceNumber, userId) {
    const job = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      invoiceNumber,
      userId: userId.substring(0, 8) + '...', // Gekürzt für Privacy
      status: 'running',
      startedAt: new Date().toISOString(),
      completedAt: null,
      error: null,
      pdfPath: null
    };

    jobs.unshift(job);

    // Alte Jobs entfernen
    if (jobs.length > MAX_JOBS) {
      jobs.pop();
    }

    return job.id;
  },

  // Job erfolgreich abschließen
  complete(jobId, pdfPath) {
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      job.status = 'completed';
      job.completedAt = new Date().toISOString();
      job.pdfPath = pdfPath;
    }
  },

  // Job als fehlgeschlagen markieren
  fail(jobId, error) {
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      job.status = 'failed';
      job.completedAt = new Date().toISOString();
      job.error = error;
    }
  },

  // Alle Jobs abrufen
  getAll() {
    return jobs;
  },

  // Statistiken
  getStats() {
    const now = new Date();
    const last24h = jobs.filter(j =>
      new Date(j.startedAt) > new Date(now - 24 * 60 * 60 * 1000)
    );

    return {
      total: jobs.length,
      running: jobs.filter(j => j.status === 'running').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      last24h: {
        total: last24h.length,
        completed: last24h.filter(j => j.status === 'completed').length,
        failed: last24h.filter(j => j.status === 'failed').length
      }
    };
  }
};

module.exports = jobTracker;
