import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { Course, LegalSection } from '../types';

interface ReviewsSectionProps {
  courses: Course[];
  defaultReviewerName?: string;
}

interface StudentReview {
  id: string;
  studentName: string;
  track: LegalSection;
  courseTitle: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

const INITIAL_REVIEWS: StudentReview[] = [
  {
    id: 'rev_1',
    studentName: 'Chidinma Okafor',
    track: 'law_school',
    courseTitle: 'Criminal Litigation: Bail, Charges & Trial Advocacy',
    rating: 5,
    comment:
      'Barrister Adeyemi breaks down drafting criminal charges and bail objections step by step. Watching Lesson 1 convinced me immediately before enrolling.',
    dateLabel: 'Nov 2026',
  },
  {
    id: 'rev_2',
    studentName: 'Tunde Babatunde',
    track: 'university',
    courseTitle: 'Constitutional Law & Judicial Review',
    rating: 5,
    comment:
      'Clear structure on locus standi and federalism doctrines. Helped me raise my 300-level Public Law exam score significantly.',
    dateLabel: 'Nov 2026',
  },
  {
    id: 'rev_3',
    studentName: 'Zainab Ibrahim',
    track: 'law_school',
    courseTitle: 'Corporate Law Practice & CAC Filings',
    rating: 5,
    comment:
      'Practical CAMA 2020 incorporation checklists and board resolution templates made Corporate Practice my strongest Bar Finals paper.',
    dateLabel: 'Oct 2026',
  },
  {
    id: 'rev_4',
    studentName: 'Kelechi Nwosu',
    track: 'university',
    courseTitle: 'Law of Contract: Formation & Remedies',
    rating: 4,
    comment:
      'Strong breakdown of Carlill, Dunlop, and exclusion clauses. Streamed cleanly on my phone with zero lag.',
    dateLabel: 'Oct 2026',
  },
];

const STORAGE_KEY = 'lawstead_student_reviews_v1';

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  courses,
  defaultReviewerName = '',
}) => {
  const [reviews, setReviews] = useState<StudentReview[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StudentReview[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_REVIEWS;
  });

  const [filterTrack, setFilterTrack] = useState<'all' | LegalSection>('all');
  const [studentName, setStudentName] = useState(defaultReviewerName);
  const [track, setTrack] = useState<LegalSection>('university');
  const [courseTitle, setCourseTitle] = useState(courses[0]?.title || 'University Law Module');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (defaultReviewerName && !studentName) {
      setStudentName(defaultReviewerName);
    }
  }, [defaultReviewerName, studentName]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // ignore storage errors
    }
  }, [reviews]);

  const filteredReviews = useMemo(
    () =>
      reviews.filter((r) => (filterTrack === 'all' ? true : r.track === filterTrack)),
    [reviews, filterTrack]
  );

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '5.0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim().length < 2 || comment.trim().length < 8) return;

    const newReview: StudentReview = {
      id: `rev_${Date.now()}`,
      studentName: studentName.trim().slice(0, 80),
      track,
      courseTitle,
      rating,
      comment: comment.trim().slice(0, 600),
      dateLabel: 'Just now',
    };

    setReviews((prev) => [newReview, ...prev]);
    setComment('');
    setSubmittedNotice(true);
    window.setTimeout(() => setSubmittedNotice(false), 3500);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="bg-gradient-to-br from-[#081426] to-[#13294B] text-white rounded-2xl p-6 sm:p-9 border border-[#1E3B68] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#EBC05A]">
            Ratings and Reviews
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white">
            Student Outcomes Across University Law &amp; Law School
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Read verified feedback from LL.B. undergraduates and Bar Finals candidates studying on LAW STEAD.
          </p>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-xl px-6 py-4 flex items-center gap-4 shrink-0">
          <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#EBC05A]">
            {avgRating}
          </div>
          <div>
            <div className="flex items-center gap-1 text-[#EBC05A]">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="w-4 h-4 fill-[#EBC05A] text-[#EBC05A]" />
              ))}
            </div>
            <p className="text-xs text-slate-200 mt-1 font-mono-tabular">
              Based on {reviews.length} student reviews
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h2 className="font-display text-xl font-semibold text-[#081426]">
              Verified Reviews
            </h2>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'university', 'law_school'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterTrack(t)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    filterTrack === t
                      ? 'bg-white text-[#081426] shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-[#081426]'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'university' ? 'University Law' : 'Law School'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <article
                key={review.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#081426]">{review.studentName}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {review.track === 'university' ? 'University Law' : 'Law School'} · {review.courseTitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= review.rating
                            ? 'fill-[#EBC05A] text-[#EBC05A]'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-[11px] text-slate-400 font-mono-tabular">
                      {review.dateLabel}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{review.comment}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#081426]">
              Leave a Course Review
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Share your experience to help incoming University Law and Law School students.
            </p>
          </div>

          {submittedNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Your review has been published.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Your Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Amaka Eze"
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#081426]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Track</label>
                <select
                  value={track}
                  onChange={(e) => setTrack(e.target.value as LegalSection)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#081426]"
                >
                  <option value="university">University Law</option>
                  <option value="law_school">Law School</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Rating</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#081426]"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Needs Work</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
              <select
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#081426]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.title}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Review</label>
              <textarea
                rows={4}
                required
                minLength={8}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What stood out about the tutor's lectures and legal drafting examples?"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#081426]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#081426] text-white text-sm font-semibold hover:bg-[#13294B] transition-colors"
            >
              Submit Review
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
