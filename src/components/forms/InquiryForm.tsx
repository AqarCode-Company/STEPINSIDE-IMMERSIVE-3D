import React, { useEffect, useState } from 'react';
import { CheckCircle2, Paperclip } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  Card,
  Checkbox,
  FileDropzone,
  FormField,
  PrimaryButton,
  Select,
  Textarea,
  TextInput,
} from '../ui';

interface InquiryFormProps {
  defaultInquiryType?: string;
  defaultService?: string;
}

const COUNTRY_OPTIONS = [
  { value: 'Egypt', label: 'Egypt' },
  { value: 'Saudi Arabia', label: 'Saudi Arabia' },
  { value: 'United Arab Emirates', label: 'United Arab Emirates' },
  { value: 'Qatar', label: 'Qatar' },
  { value: 'International', label: 'International' },
];

const INDUSTRY_OPTIONS = [
  { value: 'Furniture & Retail', label: 'Furniture & Retail' },
  { value: 'E-Commerce', label: 'E-Commerce' },
  { value: 'Real Estate', label: 'Real Estate' },
  { value: 'Architecture & Interior Design', label: 'Architecture & Interior Design' },
  { value: 'Marketing & Advertising', label: 'Marketing & Advertising' },
];

const INQUIRY_TYPE_OPTIONS = [
  { value: 'Request a demo', label: 'Request a demo' },
  { value: 'General inquiry', label: 'General inquiry' },
  { value: 'AR project inquiry', label: 'AR project inquiry' },
  { value: '3D visualization inquiry', label: '3D visualization inquiry' },
  { value: 'Real estate project inquiry', label: 'Real estate project inquiry' },
  { value: 'Partnership inquiry', label: 'Partnership inquiry' },
];

const SERVICE_OPTIONS = [
  { value: '3D Product Viewer', label: '3D Product Viewer' },
  { value: 'AR for E-Commerce', label: 'AR for E-Commerce' },
  { value: 'AR Marketing', label: 'AR Marketing' },
  { value: '2D to 3D Converter', label: '2D to 3D Converter' },
  { value: 'Interactive Real Estate', label: 'Interactive Real Estate' },
  { value: 'Floor Plan Visualization', label: 'Floor Plan Visualization' },
];

const TIMELINE_OPTIONS = [
  { value: 'Immediate (30 days)', label: 'Immediate (30 days)' },
  { value: '1-2 Months', label: '1-2 Months' },
  { value: 'Quarter Ahead', label: 'Quarter Ahead' },
  { value: 'Exploratory', label: 'Exploratory' },
];

export const InquiryForm: React.FC<InquiryFormProps> = ({
  defaultInquiryType = 'Request a demo',
  defaultService = '3D Product Viewer',
}) => {
  const { locale, t, pushToast, studioDraft, trackEvent } = useApp();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    country: 'Egypt',
    industry: 'Furniture & Retail',
    inquiryType: defaultInquiryType,
    serviceOfInterest: studioDraft.inquiryService || defaultService,
    budgetRange: '',
    timeline: '1-2 Months',
    projectDescription: studioDraft.inquiryNotes || '',
    attachmentName: '',
    consent: true,
  });

  useEffect(() => {
    if (studioDraft.inquiryService || studioDraft.inquiryNotes) {
      setForm((prev) => ({
        ...prev,
        serviceOfInterest: studioDraft.inquiryService || prev.serviceOfInterest,
        projectDescription: studioDraft.inquiryNotes || prev.projectDescription,
      }));
    }
  }, [studioDraft.inquiryService, studioDraft.inquiryNotes]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = locale === 'ar' ? 'الاسم مطلوب' : 'Full name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = locale === 'ar' ? 'بريد إلكتروني غير صالح' : 'Valid business email is required';
    }
    if (form.phone.trim().length < 6) next.phone = locale === 'ar' ? 'رقم الهاتف مطلوب' : 'Phone number is required';
    if (form.company.trim().length < 1) next.company = locale === 'ar' ? 'اسم الشركة مطلوب' : 'Company name is required';
    if (form.projectDescription.trim().length < 10) {
      next.projectDescription =
        locale === 'ar' ? 'يرجى كتابة وصف مختصر لا يقل عن 10 أحرف' : 'Please provide at least 10 characters';
    }
    if (!form.consent) {
      next.consent = locale === 'ar' ? 'الموافقة مطلوبة' : 'Consent is required';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        pushToast('error', locale === 'ar' ? 'تعذر إرسال الطلب، تحقق من الحقول' : 'Failed to submit inquiry.');
        return;
      }
      const data = (await res.json()) as { lead: { id: string } };
      setSubmittedId(data.lead.id);
      trackEvent('quote_requested', { service: form.serviceOfInterest });
      pushToast('success', t.form.successTitle);
    } catch {
      pushToast('error', locale === 'ar' ? 'خطأ في الاتصال بالخادم' : 'Network error submitting inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <Card
        padding="lg"
        className="border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 text-center"
      >
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t.form.successTitle}</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t.form.successBody}</p>
        <div className="mt-3 font-mono text-xs text-slate-500">REF: {submittedId}</div>
        <div className="mt-5">
          <PrimaryButton
            type="button"
            size="sm"
            onClick={() => {
              setSubmittedId(null);
              setForm((prev) => ({ ...prev, projectDescription: '' }));
            }}
          >
            {locale === 'ar' ? 'إرسال طلب آخر' : 'Submit Another Inquiry'}
          </PrimaryButton>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label={t.form.name} required error={errors.name}>
          <TextInput
            type="text"
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </FormField>

        <FormField label={t.form.email} required error={errors.email}>
          <TextInput
            type="email"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </FormField>

        <FormField label={t.form.phone} required error={errors.phone}>
          <TextInput
            type="tel"
            value={form.phone}
            error={errors.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </FormField>

        <FormField label={t.form.company} required error={errors.company}>
          <TextInput
            type="text"
            value={form.company}
            error={errors.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
          />
        </FormField>

        <FormField label={t.form.country}>
          <Select
            searchable
            value={form.country}
            options={COUNTRY_OPTIONS}
            ariaLabel={t.form.country}
            onChange={(val) => setForm({ ...form, country: val })}
          />
        </FormField>

        <FormField label={t.form.industry}>
          <Select
            searchable
            value={form.industry}
            options={INDUSTRY_OPTIONS}
            ariaLabel={t.form.industry}
            onChange={(val) => setForm({ ...form, industry: val })}
          />
        </FormField>

        <FormField label={t.form.inquiryType}>
          <Select
            value={form.inquiryType}
            options={INQUIRY_TYPE_OPTIONS}
            ariaLabel={t.form.inquiryType}
            onChange={(val) => setForm({ ...form, inquiryType: val })}
          />
        </FormField>

        <FormField label={t.form.service}>
          <Select
            value={form.serviceOfInterest}
            options={SERVICE_OPTIONS}
            ariaLabel={t.form.service}
            onChange={(val) => setForm({ ...form, serviceOfInterest: val })}
          />
        </FormField>

        <FormField label={t.form.budget}>
          <TextInput
            type="text"
            placeholder="e.g. EGP 100k - 250k / USD 5k+"
            value={form.budgetRange}
            onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
          />
        </FormField>

        <FormField label={t.form.timeline}>
          <Select
            value={form.timeline}
            options={TIMELINE_OPTIONS}
            ariaLabel={t.form.timeline}
            onChange={(val) => setForm({ ...form, timeline: val })}
          />
        </FormField>
      </div>

      <FormField label={t.form.description} required error={errors.projectDescription}>
        <Textarea
          rows={4}
          value={form.projectDescription}
          error={errors.projectDescription}
          onChange={(e) => setForm({ ...form, projectDescription: e.target.value })}
        />
      </FormField>

      <FileDropzone
        label={t.form.attachment}
        fileName={form.attachmentName}
        icon={<Paperclip className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
        onFileSelect={(f) => setForm({ ...form, attachmentName: f.name })}
        onClear={() => setForm({ ...form, attachmentName: '' })}
      />

      <Checkbox
        checked={form.consent}
        onChange={(checked) => setForm({ ...form, consent: checked })}
        label={t.form.consent}
        error={errors.consent}
      />

      <PrimaryButton type="submit" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? t.form.submitting : t.form.submit}
      </PrimaryButton>
    </form>
  );
};
