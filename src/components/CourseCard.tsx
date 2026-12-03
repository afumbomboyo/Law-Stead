import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Play } from 'lucide-react';
import { Course, formatNaira } from '../types';

interface CourseCardProps {
  course: Course;
  isEnrolled: boolean;
  onOpenCourse: (course: Course) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  isEnrolled,
  onOpenCourse,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(4,20,55,0.1)] hover:border-[#041437]/30">
      <div
        onClick={() => onOpenCourse(course)}
        className="relative aspect-[16/10] w-full bg-[#041437] overflow-hidden cursor-pointer"
      >
        {!imgFailed && course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#041437] to-[#13294B] flex flex-col items-center justify-center p-6 text-center text-white">
            <BookOpen className="w-8 h-8 text-[#ECC268] mb-2" />
            <span className="font-display text-sm font-medium">{course.subject}</span>
          </div>
        )}

        {/* Bottom navy legibility scrim over cover image */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#031330]/90 via-[#031330]/40 to-transparent pointer-events-none" />

        <div className="absolute inset-x-3.5 bottom-3 flex items-center justify-between gap-2 text-[11px] font-medium text-white pointer-events-none">
          <span className="inline-flex items-center gap-1.5 text-[#ECC268] font-semibold">
            <Play className="w-3 h-3 fill-current" />
            Free Intro · {course.introDurationLabel}
          </span>
          <span className="font-mono-tabular text-slate-200">
            {course.lessonCount} Lessons
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#B68222]">
            <span>{course.section === 'university' ? 'University Law' : 'Law School'}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-600 truncate max-w-[180px]">{course.subject}</span>
          </div>

          <h3
            onClick={() => onOpenCourse(course)}
            className="font-display text-lg sm:text-[19px] font-semibold text-[#041437] leading-snug cursor-pointer group-hover:text-[#173361] transition-colors"
          >
            {course.title}
          </h3>

          <p className="text-xs sm:text-[13px] text-slate-600 line-clamp-2 leading-relaxed">
            {course.subtitle}
          </p>
        </div>

        <div className="space-y-3.5">
          <div className="flex items-center gap-2.5 text-xs text-slate-700 pt-1">
            <span className="w-6 h-6 rounded-full bg-[#041437] text-[#ECC268] font-display font-bold text-[10px] flex items-center justify-center shrink-0">
              {course.tutorName
                .replace(/^(Prof\.|Dr\.|Barrister)\s+/i, '')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <span className="font-medium truncate">{course.tutorName}</span>
          </div>

          <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <div className="font-mono-tabular">
              {isEnrolled ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Enrolled
                </span>
              ) : (
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-sans font-semibold">
                    Course Fee
                  </span>
                  <span className="text-base sm:text-lg font-bold text-[#041437] leading-tight">
                    {formatNaira(course.price)}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenCourse(course)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl bg-[#041437] text-white text-xs font-semibold hover:bg-[#13294B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isEnrolled ? 'Continue Course' : 'View Course'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#ECC268]" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
