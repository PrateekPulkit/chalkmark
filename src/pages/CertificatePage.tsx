import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Printer, CheckCircle2 } from 'lucide-react';
import { api, type CertificateData } from '../lib/api';

export function CertificatePage() {
  const { certId } = useParams<{ certId: string }>();
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!certId) return;
    api
      .getCertificate(certId)
      .then((res) => setCert(res.certificate))
      .catch((err) => setError(err instanceof Error ? err.message : 'Certificate not found'));
  }, [certId]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FEF08A] p-6">
        <div className="rounded-3xl border-2 border-stone-900 bg-white p-8 text-center shadow-xs">
          <h1 className="text-lg font-bold text-stone-900">Certificate Not Found</h1>
          <p className="mt-2 text-sm text-stone-600">{error}</p>
          <Link to="/" className="mt-4 inline-block text-sm font-bold text-[#EA580C]">
            Back to Chalkmark
          </Link>
        </div>
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="min-h-screen bg-[#FEF08A] p-12 text-center text-sm font-semibold text-stone-700">
        Verifying certificate...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FEF08A] px-6 py-12">
      <div className="no-print mx-auto mb-6 flex max-w-3xl items-center justify-between">
        <Link
          to={`/p/${cert.playbookSlug}`}
          className="btn-3d-green bg-[#BBF7D0] px-4 py-2 text-sm font-bold text-stone-900 hover:bg-[#86EFAC]"
        >
          ← Back to Training
        </Link>
        <button
          onClick={() => window.print()}
          className="btn-3d-orange inline-flex items-center gap-2 bg-[#EA580C] px-4 py-2 text-sm font-bold text-white hover:bg-[#C2410C]"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      <div className="card-3d-green mx-auto max-w-3xl border-8 border-double border-[#16A34A] bg-white p-10 text-center sm:p-14">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#BBF7D0] text-[#15803D]">
          <Award className="h-9 w-9" />
        </div>
        <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.25em] text-[#EA580C]">
          Certificate of Completion
        </p>
        <h1 className="mt-4 text-3xl font-extrabold text-stone-900 sm:text-4xl">{cert.learnerName}</h1>
        <p className="mt-1 text-sm text-stone-500">{cert.learnerEmail}</p>

        <p className="mx-auto mt-6 max-w-lg text-base text-stone-700">
          has successfully completed the SOP training and passed the certification assessment for
        </p>
        <h2 className="mt-3 text-xl font-extrabold text-stone-900 sm:text-2xl">{cert.playbookTitle}</h2>
        <p className="mt-1 text-sm font-semibold text-stone-600">
          Issued by {cert.workspaceName} • {cert.playbookCategory}
        </p>

        <div className="mt-8 grid grid-cols-3 gap-4 border-t-2 border-stone-100 pt-6 text-left text-xs text-stone-500">
          <div className="rounded-xl bg-[#DCFCE7] p-3">
            <span className="block font-bold uppercase tracking-wider text-[#166534]">Score Achieved</span>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold text-[#15803D]">
              <CheckCircle2 className="h-4 w-4" />
              {cert.score}% ({cert.correctCount}/{cert.totalQuestions})
            </span>
          </div>
          <div className="rounded-xl bg-[#DBEAFE] p-3">
            <span className="block font-bold uppercase tracking-wider text-[#1E40AF]">Date Issued</span>
            <span className="mt-1 block text-sm font-bold text-stone-900">
              {new Date(cert.completedAt).toLocaleDateString()}
            </span>
          </div>
          <div className="rounded-xl bg-[#FFEDD5] p-3">
            <span className="block font-bold uppercase tracking-wider text-[#9A3412]">Certificate ID</span>
            <span className="mt-1 block font-mono text-sm font-bold text-stone-900">{cert.certificateId}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
