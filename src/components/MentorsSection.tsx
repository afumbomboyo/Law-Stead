import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap, Scale } from 'lucide-react';
import { Course, LegalSection, formatNaira } from '../types';

interface MentorsSectionProps {
  courses: Course[];
  onOpenCourse: (course: Course) => void;
  onExploreTrack: (track: LegalSection) => void;
}

interface MentorBio {
  credentials: string;
  chambers: string;
  focus: string;
  experience: string;
}

const MENTOR_BIOS: Record<string, MentorBio> = {
  'Prof. Alistair Vance, LL.D.': {
    credentials: 'LL.D., Senior Academic Fellow',
    chambers: 'Faculty of Public Law & Constitutional Studies',
    focus: 'Judicial review, federalism, fundamental rights litigation, and legislative interpretation.',
    experience: '18 years teaching LL.B. jurisprudence & constitutional advocacy',
  },
  'Dr. Clara Mensah, Ph.D.': {
    credentials: 'Ph.D. (Commercial Law), Barrister & Solicitor',
    chambers: 'Mensah Commercial & Obligations Chambers',
    focus: 'Contract formation, commercial remedies, exclusion clauses, and appellate case analysis.',
    experience: '14 years lecturing Contract Law & commercial advisory',
  },
  'Barrister Kofi Adeyemi, KC': {
    credentials: 'Senior Litigation Counsel, Bar Finals Coach',
    chambers: 'Adeyemi & Associates Litigation Practice',
    focus: 'Criminal litigation, bail applications, drafting charges, and evidentiary objections.',
    experience: '21 years active trial practice & Nigerian Law School Bar Finals mentoring',
  },
  'Evelyn Thorne, Esq.': {
    credentials: 'LL.M. (Corporate Finance), Managing Partner',
    chambers: 'Thorne Corporate & CAC Practice Group',
    focus: 'Company incorporation, board governance, corporate restructuring, and CAMA compliance.',
    experience: '15 years corporate transactional practice & Law School instruction',
  },
};

export const MentorsSection: React.FC<MentorsSectionProps> = ({
  courses,
  onOpenCourse,
  onExploreTrack,
}) => {
  const [trackFilter, setTrackFilter] = useState<'all' | LegalSection>('all');

  const mentors = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        sections: Set<LegalSection>;
        subjects: Set<string>;
        courses: Course[];
      }
    >();

    for (const course of courses) {
      const existing = map.get(course.tutorName);
      if (existing) {
        existing.sections.add(course.section);
        existing.subjects.add(course.subject);
        existing.courses.push(course);
      } else {
        map.set(course.tutorName, {
          name: course.tutorName,
          sections: new Set([course.section]),
          subjects: new Set([course.subject]),
          courses: [course],
        });
      }
    }

    return Array.from(map.values()).filter((m) =>
      trackFilter === 'all' ? true : m.sections.has(trackFilter)
    );
  }, [courses, trackFilter]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
      <div className="bg-gradient-to-br from-[#081426] to-[#13294B] text-white rounded-2xl p-6 sm:p-9 border border-[#1E3B68] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#EBC05A]">
            LAWSTEAD Faculty &amp; Counsel
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white">
            Learn Directly from Practicing Counsel and Senior Lecturers
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Every module on LAW STEAD is taught by verified legal academics and courtroom practitioners dedicated to University LL.B. mastery and Bar Finals success.
          </p>
        </div>

        <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-white/10 rounded-xl border border-white/15 shrink-0">
          <button
            type="button"
            onClick={() => setTrackFilter('all')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              trackFilter === 'all'
                ? 'bg-[#EBC05A] text-[#081426]'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            All Mentors
          </button>
          <button
            type="button"
            onClick={() => setTrackFilter('university')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              trackFilter === 'university'
                ? 'bg-[#EBC05A] text-[#081426]'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            University Law
          </button>
          <button
            type="button"
            onClick={() => setTrackFilter('law_school')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              trackFilter === 'law_school'
                ? 'bg-[#EBC05A] text-[#081426]'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            Law School
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {mentors.map((mentor) => {
          const bio = MENTOR_BIOS[mentor.name] || {
            credentials: 'Verified LAW STEAD Legal Tutor',
            chambers: 'LAW STEAD Teaching Chambers',
            focus: Array.from(mentor.subjects).join(', '),
            experience: `${mentor.courses.length} structured legal course${mentor.courses.length === 1 ? '' : 's'} published`,
          };
          const sectionLabels = Array.from(mentor.sections).map((s) =>
            s === 'university' ? 'University Law' : 'Law School'
          );
          const primaryCourse = mentor.courses[0];

          return (
            <article
              key={mentor.name}
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#081426] text-[#EBC05A] flex items-center justify-center shrink-0 font-display text-lg font-bold">
                      {mentor.name
                        .replace(/^(Prof\.|Dr\.|Barrister)\s+/i, '')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-semibold text-[#081426] leading-snug">
                        {mentor.name}
                      </h2>
                      <p className="text-xs font-medium text-[#1E3A5F] mt-0.5">
                        {bio.credentials}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{sectionLabels.join(' & ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{bio.chambers}</span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{bio.focus}</p>
                <p className="text-xs text-slate-500">{bio.experience}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">
                  Published Courses ({mentor.courses.length})
                </p>
                <div className="space-y-2">
                  {mentor.courses.map((course) => (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => onOpenCourse(course)}
                      className="w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#081426] hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[#081426] truncate">
                          {course.title}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono-tabular">
                          {course.lessonCount} Lessons · {formatNaira(course.price)}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#1E3A5F] shrink-0" />
                    </button>
                  ))}
                </div>

                {primaryCourse && (
                  <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <button
                      type="button"
                      onClick={() => onExploreTrack(primaryCourse.section)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A5F] hover:text-[#081426]"
                    >
                      {primaryCourse.section === 'university' ? (
                        <BookOpen className="w-3.5 h-3.5" />
                      ) : (
                        <GraduationCap className="w-3.5 h-3.5" />
                      )}
                      Browse {primaryCourse.section === 'university' ? 'University Law' : 'Law School'} Track
                    </button>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Scale className="w-3.5 h-3.5 text-[#C48F2A]" />
                      Free intro preview included
                    </span>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
