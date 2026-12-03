import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  ChevronDown,
  GraduationCap,
  Home,
  Info,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Menu,
  PlayCircle,
  Search,
  ShieldCheck,
  Star,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  ActiveSession,
  ActiveTab,
  ContactLoginMethod,
  Course,
  Enrollment,
  Lesson,
  RegistrationIntake,
  UserProfile,
  VisitorTrack,
  toAuthIdentifier,
} from './types';
import {
  BrandCrest,
  FilledInfoIcon,
  FilledInfoIconLightCutout,
  FilledMailIcon,
  HeroJusticeVisual,
  SolidBookIcon,
  SolidUsersIcon,
} from './components/BrandCrest';
import { CourseCard } from './components/CourseCard';
import { CourseDetailView } from './components/CourseDetailView';
import { TutorStudio } from './components/TutorStudio';
import { TutorRegistrationPage } from './components/TutorRegistrationPage';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { MentorsSection } from './components/MentorsSection';
import { LawsteadAISection } from './components/LawsteadAISection';
import { ReviewsSection } from './components/ReviewsSection';
import { AuthModal } from './components/AuthModal';
import { SingleSessionModal } from './components/SingleSessionModal';
import { SEEDED_CATALOG } from './data/seededCatalog';

function getTabSessionId(): string {
  const key = 'lawstead_tab_session_id';
  let existing = sessionStorage.getItem(key);
  if (!existing) {
    existing = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, existing);
  }
  return existing;
}

function getDeviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Mobile Browser';
  if (/Android/i.test(ua)) return 'Android Mobile Browser';
  if (/Mac/i.test(ua)) return 'macOS Desktop Browser';
  if (/Windows/i.test(ua)) return 'Windows Desktop Browser';
  return 'Web Browser Session';
}

export default function App() {
  const sessionId = useMemo(() => getTabSessionId(), []);
  const deviceLabel = useMemo(() => getDeviceLabel(), []);

  // Hidden /register/tutor route detection (zero public links on main platform)
  const [isTutorRegisterRoute, setIsTutorRegisterRoute] = useState(
    () => window.location.pathname.replace(/\/+$/, '') === '/register/tutor'
  );

  useEffect(() => {
    const handlePopState = () => {
      setIsTutorRegisterRoute(
        window.location.pathname.replace(/\/+$/, '') === '/register/tutor'
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Navigation & Visitor Track
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [visitorTrack, setVisitorTrack] = useState<VisitorTrack>('all');
  const [visitingMenuOpen, setVisitingMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Auth & Single-Session State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [sessionConfirmed, setSessionConfirmed] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'onboarding'>('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const pendingIntakeRef = useRef<RegistrationIntake | null>(null);

  const [sessionConflict, setSessionConflict] = useState<{
    uid: string;
    deviceLabel: string;
    user: User;
  } | null>(null);
  const [kickedMessage, setKickedMessage] = useState<string | null>(null);
  const intentionalSignOutRef = useRef(false);

  // Catalog & Enrollments (bundled fallback ensures catalog renders on static hosts like Vercel)
  const [seededCourses, setSeededCourses] = useState<Course[]>(SEEDED_CATALOG.courses);
  const [seededLessonsByCourse, setSeededLessonsByCourse] = useState<Record<string, Lesson[]>>(
    SEEDED_CATALOG.lessonsByCourse
  );
  const [firestoreCourses, setFirestoreCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [dockVisitingOpen, setDockVisitingOpen] = useState(false);

  const navigateToCourses = useCallback(() => {
    setActiveTab('home');
    setMobileMenuOpen(false);
    setVisitingMenuOpen(false);
    setDockVisitingOpen(false);
    window.setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  const openLoginAction = useCallback(() => {
    setMobileMenuOpen(false);
    setVisitingMenuOpen(false);
    setDockVisitingOpen(false);
    if (userProfile && sessionConfirmed) {
      setAccountMenuOpen((prev) => !prev);
      return;
    }
    setAuthModalMode('signin');
    setAuthError(null);
    setAuthModalOpen(true);
  }, [sessionConfirmed, userProfile]);

  // Refresh foundational catalog from Express when running full-stack server
  useEffect(() => {
    fetch('/api/catalog')
      .then((r) => {
        const contentType = r.headers.get('content-type') || '';
        if (!r.ok || !contentType.includes('application/json')) return null;
        return r.json();
      })
      .then((data: { courses?: Course[]; lessonsByCourse?: Record<string, Lesson[]> } | null) => {
        if (!data) return;
        if (Array.isArray(data.courses) && data.courses.length > 0) setSeededCourses(data.courses);
        if (data.lessonsByCourse) setSeededLessonsByCourse(data.lessonsByCourse);
      })
      .catch(() => undefined);
  }, []);

  // Subscribe to published courses in Firestore
  useEffect(() => {
    const q = query(collection(db, 'courses'), where('status', '==', 'published'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setFirestoreCourses(snap.docs.map((d) => d.data() as Course));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'courses');
      }
    );
    return () => unsub();
  }, []);

  const claimSessionLock = useCallback(
    async (user: User) => {
      const sessPath = `active_sessions/${user.uid}`;
      try {
        await setDoc(doc(db, 'active_sessions', user.uid), {
          uid: user.uid,
          sessionId,
          deviceLabel,
          updatedAt: serverTimestamp(),
        });
        setSessionConfirmed(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, sessPath);
      }
    },
    [deviceLabel, sessionId]
  );

  const persistRegistrationIntake = useCallback(
    async (user: User, intake: RegistrationIntake, hasExistingProfile: boolean) => {
      const userPath = `users/${user.uid}`;
      const privatePath = `users/${user.uid}/private/info`;

      const profilePayload: UserProfile = {
        uid: user.uid,
        displayName: intake.fullName.slice(0, 100),
        role: intake.role,
        track: intake.track,
        ...(intake.institution ? { institution: intake.institution.slice(0, 120) } : {}),
      };

      try {
        if (hasExistingProfile) {
          await updateDoc(doc(db, 'users', user.uid), {
            displayName: profilePayload.displayName,
            role: profilePayload.role,
            track: profilePayload.track,
            ...(profilePayload.institution ? { institution: profilePayload.institution } : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid), {
            ...profilePayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const primaryEmail = (
          intake.contactMethod === 'email'
            ? intake.contactValue
            : user.email || 'user@lawstead.edu'
        ).slice(0, 200);

        await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          uid: user.uid,
          email: primaryEmail,
          dob: intake.dob.slice(0, 20),
          contactMethod: intake.contactMethod,
          ...(intake.contactMethod === 'phone'
            ? { phoneNumber: intake.contactValue.slice(0, 30) }
            : {}),
          updatedAt: serverTimestamp(),
        });

        setUserProfile(profilePayload);
        setVisitorTrack(intake.track);
        setAuthModalOpen(false);
        pendingIntakeRef.current = null;

        if (intake.role === 'tutor') {
          if (window.location.pathname === '/register/tutor') {
            window.history.replaceState({}, '', '/');
            setIsTutorRegisterRoute(false);
          }
          setActiveTab('tutor_studio');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${userPath} / ${privatePath}`);
      }
    },
    []
  );

  const hydrateUserProfile = useCallback(
    async (user: User) => {
      const userPath = `users/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        const pending = pendingIntakeRef.current;

        if (pending) {
          await persistRegistrationIntake(user, pending, snap.exists());
          return;
        }

        if (snap.exists()) {
          const profile = snap.data() as UserProfile;
          setUserProfile(profile);
          setVisitorTrack(profile.track);
          setAuthModalOpen(false);

          // Registered tutors logging back in from main Sign In enter their Tutor Studio directly
          if (profile.role === 'tutor' && window.location.pathname !== '/register/tutor') {
            setActiveTab('tutor_studio');
          }
        } else {
          setAuthModalMode('onboarding');
          setAuthModalOpen(true);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
      }
    },
    [persistRegistrationIntake]
  );

  // Firebase Auth listener + Single-Session lock verification
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setUserProfile(null);
        setSessionConfirmed(false);
        setEnrollments([]);
        return;
      }

      try {
        const sessSnap = await getDoc(doc(db, 'active_sessions', user.uid));
        if (sessSnap.exists()) {
          const data = sessSnap.data() as ActiveSession & { updatedAt?: Timestamp };
          const updatedMillis = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now();
          const isRecent = Date.now() - updatedMillis < 5 * 60 * 1000;
          if (data.sessionId && data.sessionId !== sessionId && isRecent) {
            setSessionConfirmed(false);
            setSessionConflict({
              uid: user.uid,
              deviceLabel: data.deviceLabel || 'Another Device',
              user,
            });
            return;
          }
        }
        await claimSessionLock(user);
        await hydrateUserProfile(user);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `active_sessions/${user.uid}`);
      }
    });

    return () => unsub();
  }, [claimSessionLock, hydrateUserProfile, sessionId]);

  // Real-time Single-Session Displacement Watcher + Heartbeat
  useEffect(() => {
    if (!authReady || !firebaseUser || !sessionConfirmed) return;

    const sessDocRef = doc(db, 'active_sessions', firebaseUser.uid);
    const unsub = onSnapshot(
      sessDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as ActiveSession;
        if (data.sessionId && data.sessionId !== sessionId && !intentionalSignOutRef.current) {
          setSessionConfirmed(false);
          setUserProfile(null);
          void signOut(auth);
          setKickedMessage(
            `Another login occurred from "${data.deviceLabel}". LAW STEAD allows only one person to be logged into an account at the same time.`
          );
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `active_sessions/${firebaseUser.uid}`);
      }
    );

    const heartbeat = window.setInterval(() => {
      void setDoc(
        sessDocRef,
        {
          uid: firebaseUser.uid,
          sessionId,
          deviceLabel,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => undefined);
    }, 25000);

    return () => {
      unsub();
      window.clearInterval(heartbeat);
    };
  }, [authReady, firebaseUser, sessionConfirmed, sessionId, deviceLabel]);

  // Subscribe to student's enrollments
  useEffect(() => {
    if (!authReady || !firebaseUser || !sessionConfirmed) {
      setEnrollments([]);
      return;
    }
    const q = query(
      collection(db, 'enrollments'),
      where('studentId', '==', firebaseUser.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEnrollments(snap.docs.map((d) => d.data() as Enrollment));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'enrollments');
      }
    );
    return () => unsub();
  }, [authReady, firebaseUser, sessionConfirmed]);

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in your Firebase Console (Authentication → Sign-in method → Email/Password). Enable it there or use Google Sign-In below.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email or phone number already exists. Please use Sign In instead.';
    }
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
      return 'Invalid login credentials. Check your email/phone and password.';
    }
    return msg || 'Authentication failed.';
  };

  const handleEmailPasswordLogin = async (
    method: ContactLoginMethod,
    identifier: string,
    password: string
  ) => {
    setAuthError(null);
    setAuthBusy(true);
    pendingIntakeRef.current = null;
    try {
      const authEmail = toAuthIdentifier(method, identifier);
      await signInWithEmailAndPassword(auth, authEmail, password);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailPasswordSignUp = async (intake: RegistrationIntake) => {
    if (!intake.password) return;
    setAuthError(null);
    setAuthBusy(true);
    pendingIntakeRef.current = { ...intake, password: undefined };
    try {
      const authEmail = toAuthIdentifier(intake.contactMethod, intake.contactValue);
      const cred = await createUserWithEmailAndPassword(auth, authEmail, intake.password);
      await updateProfile(cred.user, { displayName: intake.fullName.slice(0, 100) }).catch(
        () => undefined
      );
    } catch (err) {
      pendingIntakeRef.current = null;
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthBusy(true);
    pendingIntakeRef.current = null;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCompleteOnboarding = async (intake: RegistrationIntake) => {
    const user = auth.currentUser;
    if (!user) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      await persistRegistrationIntake(user, intake, snap.exists());
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateTutorPasswordAccount = async (intake: RegistrationIntake) => {
    if (!intake.password) return;
    setAuthError(null);
    setAuthBusy(true);
    pendingIntakeRef.current = { ...intake, password: undefined };
    try {
      const authEmail = toAuthIdentifier(intake.contactMethod, intake.contactValue);
      const cred = await createUserWithEmailAndPassword(auth, authEmail, intake.password);
      await updateProfile(cred.user, { displayName: intake.fullName.slice(0, 100) }).catch(
        () => undefined
      );
    } catch (err) {
      pendingIntakeRef.current = null;
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleContinueTutorWithGoogle = async (
    intake: Omit<RegistrationIntake, 'password'> | null
  ) => {
    setAuthError(null);
    setAuthBusy(true);
    pendingIntakeRef.current = intake;
    try {
      const current = auth.currentUser;
      if (current && sessionConfirmed) {
        const snap = await getDoc(doc(db, 'users', current.uid));
        if (intake) {
          await persistRegistrationIntake(current, intake, snap.exists());
        } else {
          await persistRegistrationIntake(
            current,
            {
              fullName: current.displayName || 'LAW STEAD Tutor',
              dob: '',
              contactMethod: 'email',
              contactValue: current.email || 'tutor@lawstead.edu',
              track: 'university',
              role: 'tutor',
            },
            snap.exists()
          );
        }
      } else {
        if (!intake) {
          pendingIntakeRef.current = {
            fullName: 'LAW STEAD Tutor',
            dob: '',
            contactMethod: 'email',
            contactValue: '',
            track: 'university',
            role: 'tutor',
          };
        }
        await signInWithPopup(auth, googleProvider);
      }
    } catch (err) {
      pendingIntakeRef.current = null;
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    intentionalSignOutRef.current = true;
    const uid = auth.currentUser?.uid;
    if (uid) {
      await deleteDoc(doc(db, 'active_sessions', uid)).catch(() => undefined);
    }
    await signOut(auth);
    setSessionConfirmed(false);
    setUserProfile(null);
    if (activeTab === 'tutor_studio' || activeTab === 'my_learning') {
      setActiveTab('home');
    }
    window.setTimeout(() => {
      intentionalSignOutRef.current = false;
    }, 500);
  };

  const handleTakeOverSession = async () => {
    if (!sessionConflict) return;
    setAuthBusy(true);
    try {
      await claimSessionLock(sessionConflict.user);
      await hydrateUserProfile(sessionConflict.user);
      setSessionConflict(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCancelConflict = async () => {
    setSessionConflict(null);
    pendingIntakeRef.current = null;
    await signOut(auth);
  };

  const handleSessionInvalidated = useCallback((reason: string) => {
    setSessionConfirmed(false);
    setUserProfile(null);
    void signOut(auth);
    setKickedMessage(reason);
  }, []);

  // Merge Firestore tutor-published courses + foundational catalog
  const allCourses = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of seededCourses) map.set(c.id, c);
    for (const c of firestoreCourses) map.set(c.id, c);
    return Array.from(map.values());
  }, [seededCourses, firestoreCourses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCourses.filter((c) => {
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.tutorName.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q)
      );
    });
  }, [allCourses, searchQuery]);

  const universityCourses = useMemo(
    () => filteredCourses.filter((c) => c.section === 'university'),
    [filteredCourses]
  );

  const lawSchoolCourses = useMemo(
    () => filteredCourses.filter((c) => c.section === 'law_school'),
    [filteredCourses]
  );

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((e) => e.courseId)),
    [enrollments]
  );

  const enrolledCoursesList = useMemo(
    () => allCourses.filter((c) => enrolledCourseIds.has(c.id)),
    [allCourses, enrolledCourseIds]
  );

  const openCourse = (course: Course) => {
    setSelectedCourse(course);
    setActiveTab('course');
    setMobileMenuOpen(false);
    setVisitingMenuOpen(false);
    setAccountMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visitingLabel =
    visitorTrack === 'university'
      ? 'University Student'
      : visitorTrack === 'law_school'
      ? 'Law School Student'
      : 'All Tracks';

  // Dedicated hidden /register/tutor route view
  if (isTutorRegisterRoute) {
    return (
      <>
        <TutorRegistrationPage
          busy={authBusy}
          error={authError}
          alreadySignedInEmail={firebaseUser?.email || null}
          onCreateTutorPasswordAccount={(intake) => void handleCreateTutorPasswordAccount(intake)}
          onContinueTutorWithGoogle={(intake) => void handleContinueTutorWithGoogle(intake)}
          onBackToHome={() => {
            window.history.pushState({}, '', '/');
            setIsTutorRegisterRoute(false);
            setActiveTab('home');
          }}
        />
        <SingleSessionModal
          conflictInfo={sessionConflict ? { deviceLabel: sessionConflict.deviceLabel } : null}
          kickedMessage={kickedMessage}
          busy={authBusy}
          onCancelConflict={() => void handleCancelConflict()}
          onTakeOverSession={() => void handleTakeOverSession()}
          onDismissKicked={() => setKickedMessage(null)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#041437]">
      {/* Exact Mockup Dark Navy Header (#031330) */}
      <header className="sticky top-0 z-40 bg-[#031330] text-white border-b border-[#3A4B69] shadow-sm">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-8 h-14 lg:h-[84px] flex items-center justify-between gap-2">
          {/* Left: Mobile Menu Toggle + Brand Crest & Wordmark */}
          <div className="flex items-center gap-2.5 lg:pr-5 lg:border-r lg:border-white/25 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((prev) => !prev);
                setAccountMenuOpen(false);
              }}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-11 h-11 -ml-1.5 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 transition-colors shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                setMobileMenuOpen(false);
                setVisitingMenuOpen(false);
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <BrandCrest className="w-9 h-9 sm:w-12 sm:h-12 shrink-0" />
              <div className="leading-none">
                <span className="block font-sans text-lg sm:text-[25px] font-bold tracking-[0.03em] text-white whitespace-nowrap">
                  LAWSTEAD
                </span>
                <span className="hidden sm:flex items-center gap-1.5 text-[11px] italic font-medium text-slate-200 mt-1 whitespace-nowrap">
                  <span>Learn</span>
                  <span className="text-[#ECC268] not-italic">•</span>
                  <span>Prepare</span>
                  <span className="text-[#ECC268] not-italic">•</span>
                  <span>Excel</span>
                </span>
              </div>
            </button>
          </div>

          {/* Desktop 9-Item Icon-Above-Label Top Nav */}
          <nav className="hidden lg:flex items-stretch justify-between flex-1 pl-3 xl:pl-5 gap-1 xl:gap-2">
            {/* 1. HOME */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                setVisitingMenuOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2.5 xl:px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'home'
                  ? 'text-[#ECC268]'
                  : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <Home className="w-[21px] h-[21px] mb-1.5" strokeWidth={2.2} />
              <span className="text-[11px] font-semibold tracking-wide leading-tight">HOME</span>
              {activeTab === 'home' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>

            {/* 2. VISITING AS */}
            <div className="relative flex items-stretch">
              <button
                type="button"
                onClick={() => {
                  setVisitingMenuOpen((prev) => !prev);
                  setAccountMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  visitorTrack !== 'all' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
                }`}
              >
                <SolidUsersIcon className="w-[22px] h-[22px] mb-1.5" />
                <span className="text-[11px] font-semibold tracking-wide leading-tight">
                  VISITING AS
                </span>
              </button>

              {visitingMenuOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-64 bg-white text-[#041437] border border-slate-200 rounded-xl shadow-xl py-1.5 z-50">
                  <div className="px-4 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Visiting as: {visitingLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVisitorTrack('university');
                      setVisitingMenuOpen(false);
                      setActiveTab('home');
                    }}
                    className={`w-full text-left px-4 py-2 text-xs hover:bg-slate-50 ${
                      visitorTrack === 'university' ? 'font-bold text-[#041437] bg-amber-50/70' : 'text-slate-700'
                    }`}
                  >
                    University Student (University Law)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVisitorTrack('law_school');
                      setVisitingMenuOpen(false);
                      setActiveTab('home');
                    }}
                    className={`w-full text-left px-4 py-2 text-xs hover:bg-slate-50 ${
                      visitorTrack === 'law_school' ? 'font-bold text-[#041437] bg-amber-50/70' : 'text-slate-700'
                    }`}
                  >
                    Law School Student (Law School)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVisitorTrack('all');
                      setVisitingMenuOpen(false);
                      setActiveTab('home');
                    }}
                    className={`w-full text-left px-4 py-2 text-xs hover:bg-slate-50 ${
                      visitorTrack === 'all' ? 'font-bold text-[#041437] bg-amber-50/70' : 'text-slate-700'
                    }`}
                  >
                    All Legal Sections
                  </button>
                </div>
              )}
            </div>

            {/* 3. LOG IN / ACCOUNT */}
            <div className="relative flex items-stretch">
              <button
                type="button"
                onClick={openLoginAction}
                className={`flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  userProfile && sessionConfirmed ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
                }`}
              >
                {userProfile && sessionConfirmed ? (
                  <UserIcon className="w-[21px] h-[21px] mb-1.5" strokeWidth={2.2} />
                ) : (
                  <LogIn className="w-[21px] h-[21px] mb-1.5" strokeWidth={2.2} />
                )}
                <span className="text-[11px] font-semibold tracking-wide leading-tight max-w-[82px] truncate">
                  {userProfile && sessionConfirmed ? userProfile.displayName.split(' ')[0].toUpperCase() : 'LOG IN'}
                </span>
              </button>

              {userProfile && sessionConfirmed && accountMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56 bg-white text-[#041437] border border-slate-200 rounded-xl shadow-xl py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-[#041437] truncate">
                      {userProfile.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {userProfile.track === 'university' ? 'University Law' : 'Law School'}
                    </p>
                  </div>
                  {userProfile.role === 'tutor' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setActiveTab('tutor_studio');
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-[#13294B] hover:bg-slate-50"
                    >
                      Tutor Studio
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setActiveTab('my_learning');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    My Learning ({enrollments.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="w-full text-left px-4 py-2 text-xs text-red-700 hover:bg-red-50 inline-flex items-center gap-2 border-t border-slate-100 mt-1 pt-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* 4. OUR COURSES */}
            <button
              type="button"
              onClick={navigateToCourses}
              className={`relative flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'course' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <SolidBookIcon className="w-[21px] h-[21px] mb-1" />
              <span className="text-[10.5px] font-semibold tracking-wide leading-[1.15] text-center">
                OUR
                <br />
                COURSES
              </span>
              {activeTab === 'course' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>

            {/* 5. LAWSTEAD MENTORS */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('mentors');
                setVisitingMenuOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'mentors' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <SolidUsersIcon className="w-[22px] h-[22px] mb-1" />
              <span className="text-[10.5px] font-semibold tracking-wide leading-[1.15] text-center">
                LAWSTEAD
                <br />
                MENTORS
              </span>
              {activeTab === 'mentors' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>

            {/* 6. LAWSTEAD A.I */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('ai');
                setVisitingMenuOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'ai' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <BrainCircuit className="w-[21px] h-[21px] mb-1" strokeWidth={1.8} />
              <span className="text-[10.5px] font-semibold tracking-wide leading-[1.15] text-center">
                LAWSTEAD
                <br />
                A.I
              </span>
              {activeTab === 'ai' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>

            {/* 7. ABOUT US */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('about');
                setVisitingMenuOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'about' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <FilledInfoIcon className="w-[21px] h-[21px] mb-1.5" />
              <span className="text-[11px] font-semibold tracking-wide leading-tight">ABOUT US</span>
              {activeTab === 'about' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>

            {/* 8. RATINGS AND REVIEWS */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('reviews');
                setVisitingMenuOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'reviews' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <Star className="w-[21px] h-[21px] mb-1 fill-current" />
              <span className="text-[10.5px] font-semibold tracking-wide leading-[1.15] text-center">
                RATINGS AND
                <br />
                REVIEWS
              </span>
              {activeTab === 'reviews' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>

            {/* 9. CONTACT US */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('contact');
                setVisitingMenuOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2 xl:px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'contact' ? 'text-[#ECC268]' : 'text-white hover:text-[#ECC268]'
              }`}
            >
              <FilledMailIcon className="w-[22px] h-[22px] mb-1.5" />
              <span className="text-[11px] font-semibold tracking-wide leading-tight">CONTACT US</span>
              {activeTab === 'contact' && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] bg-[#ECC268]" />
              )}
            </button>
          </nav>

          {/* Mobile Right Quick Auth Button */}
          <div className="lg:hidden relative shrink-0">
            {userProfile && sessionConfirmed ? (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen((prev) => !prev);
                    setMobileMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#081426] bg-[#EBC05A] rounded-lg hover:bg-[#f2cc6f] transition-colors whitespace-nowrap shrink-0"
                >
                  <UserIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="max-w-[90px] truncate">{userProfile.displayName}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white text-[#081426] border border-slate-200 rounded-xl shadow-xl py-1.5 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-semibold text-[#081426] truncate">
                        {userProfile.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {userProfile.track === 'university' ? 'University Law' : 'Law School'}
                      </p>
                    </div>
                    {userProfile.role === 'tutor' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setActiveTab('tutor_studio');
                        }}
                        className="w-full min-h-[44px] text-left px-4 py-2 text-sm font-medium text-[#13294B] hover:bg-slate-50"
                      >
                        Tutor Studio
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setActiveTab('my_learning');
                      }}
                      className="w-full min-h-[44px] text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      My Learning ({enrollments.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="w-full min-h-[44px] text-left px-4 py-2 text-sm text-red-700 hover:bg-red-50 inline-flex items-center gap-2 border-t border-slate-100 mt-1 pt-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openLoginAction}
                className="min-h-[40px] px-3.5 py-1.5 text-xs font-bold text-[#081426] bg-[#EBC05A] rounded-lg hover:bg-[#f2cc6f] transition-colors whitespace-nowrap shrink-0"
              >
                Log In
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#162B4D] bg-[#0B1B34] text-white px-4 py-3 space-y-1 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'mentors', label: 'LAWSTEAD Mentors', icon: Users },
                { id: 'ai', label: 'LAWSTEAD A.I', icon: BrainCircuit },
                { id: 'about', label: 'About Us', icon: Info },
                { id: 'reviews', label: 'Ratings and Reviews', icon: Star },
                { id: 'contact', label: 'Contact Us', icon: Mail },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#162D52] text-[#EBC05A] font-semibold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={navigateToCourses}
              className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Our Courses
            </button>

            <div className="pt-2 pb-1 px-3 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-1.5">
                <Users className="w-3.5 h-3.5 text-[#EBC05A]" />
                <span>Visiting as</span>
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setVisitorTrack('all');
                    setActiveTab('home');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[40px] px-3 rounded-lg text-left text-xs transition-colors ${
                    visitorTrack === 'all'
                      ? 'bg-[#EBC05A] text-[#081426] font-bold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  All Legal Sections
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisitorTrack('university');
                    setActiveTab('home');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[40px] px-3 rounded-lg text-left text-xs transition-colors ${
                    visitorTrack === 'university'
                      ? 'bg-[#EBC05A] text-[#081426] font-bold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  University Student (University Law)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisitorTrack('law_school');
                    setActiveTab('home');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[40px] px-3 rounded-lg text-left text-xs transition-colors ${
                    visitorTrack === 'law_school'
                      ? 'bg-[#EBC05A] text-[#081426] font-bold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  Law School Student (Law School)
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {activeTab === 'home' && (
          <>
            {/* Full 100vh Landing Stage: Full-Bleed Background Extending Past Bottom Nav */}
            <section className="relative bg-[#041437] text-white min-h-[calc(100dvh-3.5rem)] lg:min-h-[calc(100dvh-84px)] flex flex-col justify-between overflow-hidden">
              {/* Full-Bleed Background Layer extending all the way to the bottom edge of the bottom nav */}
              <HeroJusticeVisual />

              {/* Hero Content Area */}
              <div className="relative z-10 flex-1 flex items-center">
                <div className="w-full max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-6 sm:pt-12 lg:py-12">
                  <div className="w-full lg:w-[46%] flex flex-col justify-center">
                    <p className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-tight drop-shadow-xs">
                      Welcome to
                    </p>
                    <h1 className="font-sans text-5xl sm:text-6xl lg:text-[74px] font-extrabold tracking-[0.02em] text-[#ECC268] leading-[0.98] mt-1 drop-shadow-xs">
                      LAWSTEAD
                    </h1>
                    <p className="text-lg sm:text-2xl lg:text-[24px] italic font-medium text-white leading-[1.35] mt-3 sm:mt-4">
                      Your Smart. Simple. Complete
                      <br className="hidden sm:inline" /> Law School Companion.
                    </p>
                    <p className="flex items-center gap-3 text-base sm:text-lg lg:text-[20px] font-medium text-white mt-3.5 sm:mt-5">
                      <span>Learn</span>
                      <span className="text-[#ECC268]">•</span>
                      <span>Prepare</span>
                      <span className="text-[#ECC268]">•</span>
                      <span>Excel</span>
                    </p>

                    <div className="pt-5 sm:pt-7">
                      <button
                        type="button"
                        onClick={navigateToCourses}
                        className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-full bg-[#F0BB5D] text-[#041437] text-base font-bold hover:bg-[#f6ca77] shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Get Started</span>
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom White Rounded Quick-Nav Dock Anchored Over the Bottom of the Background Image */}
              <div className="relative z-20 w-full max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 pb-3 sm:pb-4 lg:pb-5 pt-2">
                <div className="bg-white rounded-2xl shadow-[0_12px_32px_rgba(2,10,28,0.45)] border border-slate-200 px-2 py-2 sm:px-3 sm:py-2.5">
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 lg:divide-x lg:divide-slate-200 items-stretch">
                    <button
                      type="button"
                      onClick={() => setActiveTab('home')}
                      className={`min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-lg transition-colors cursor-pointer ${
                        activeTab === 'home'
                          ? 'bg-[#F3EFE6] text-[#041437]'
                          : 'text-[#041437] hover:bg-slate-50'
                      }`}
                    >
                      <Home className="w-5 h-5 mb-1.5 text-[#041437]" strokeWidth={2.2} />
                      <span className="text-[10px] sm:text-[11px] font-bold tracking-wide leading-tight text-center">
                        HOME
                      </span>
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setDockVisitingOpen((prev) => !prev)}
                        className={`w-full min-h-[60px] h-full flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none transition-colors cursor-pointer ${
                          visitorTrack !== 'all' ? 'bg-amber-50 text-[#041437]' : 'text-[#041437] hover:bg-slate-50'
                        }`}
                      >
                        <SolidUsersIcon className="w-6 h-6 mb-1 text-[#041437]" />
                        <span className="text-[10px] sm:text-[11px] font-bold tracking-wide leading-tight text-center">
                          VISITING AS
                        </span>
                      </button>
                      {dockVisitingOpen && (
                        <div className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-2 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50">
                          <button
                            type="button"
                            onClick={() => {
                              setVisitorTrack('university');
                              setDockVisitingOpen(false);
                              navigateToCourses();
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                          >
                            University Student
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVisitorTrack('law_school');
                              setDockVisitingOpen(false);
                              navigateToCourses();
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                          >
                            Law School Student
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVisitorTrack('all');
                              setDockVisitingOpen(false);
                              navigateToCourses();
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                          >
                            All Legal Sections
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={openLoginAction}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      {userProfile && sessionConfirmed ? (
                        <UserIcon className="w-5 h-5 mb-1.5 text-[#041437]" strokeWidth={2.2} />
                      ) : (
                        <LogIn className="w-5 h-5 mb-1.5 text-[#041437]" strokeWidth={2.2} />
                      )}
                      <span className="text-[10px] sm:text-[11px] font-bold tracking-wide leading-tight text-center truncate max-w-full">
                        {userProfile && sessionConfirmed ? 'ACCOUNT' : 'LOG IN'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={navigateToCourses}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <SolidBookIcon className="w-5 h-5 mb-1 text-[#041437]" />
                      <span className="text-[10px] sm:text-[10.5px] font-bold tracking-wide leading-[1.12] text-center">
                        OUR
                        <br />
                        COURSES
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('mentors')}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <SolidUsersIcon className="w-6 h-6 mb-1 text-[#041437]" />
                      <span className="text-[10px] sm:text-[10.5px] font-bold tracking-wide leading-[1.12] text-center">
                        LAWSTEAD
                        <br />
                        MENTORS
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('ai')}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <BrainCircuit className="w-5 h-5 mb-1 text-[#041437]" strokeWidth={1.8} />
                      <span className="text-[10px] sm:text-[10.5px] font-bold tracking-wide leading-[1.12] text-center">
                        LAWSTEAD
                        <br />
                        A.I
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('about')}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <FilledInfoIconLightCutout className="w-5 h-5 mb-1.5 text-[#041437]" />
                      <span className="text-[10px] sm:text-[11px] font-bold tracking-wide leading-tight text-center">
                        ABOUT US
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('reviews')}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Star className="w-5 h-5 mb-1 text-[#041437] fill-current" />
                      <span className="text-[10px] sm:text-[10.5px] font-bold tracking-wide leading-[1.12] text-center">
                        RATINGS AND
                        <br />
                        REVIEWS
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('contact')}
                      className="min-h-[60px] flex flex-col items-center justify-center px-1.5 py-2 rounded-xl lg:rounded-none text-[#041437] hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <FilledMailIcon className="w-5 h-5 mb-1.5 text-[#041437]" />
                      <span className="text-[10px] sm:text-[11px] font-bold tracking-wide leading-tight text-center">
                        CONTACT US
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Below-Hero Editorial Highlights Strip */}
            <section className="bg-white border-b border-slate-200/80">
              <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                  <button
                    type="button"
                    onClick={() => {
                      setVisitorTrack('university');
                      navigateToCourses();
                    }}
                    className="group text-left bg-[#F9F8F5] hover:bg-[#041437] border border-slate-200 hover:border-[#041437] rounded-2xl p-5 transition-all duration-200 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#041437] group-hover:bg-[#ECC268] text-[#ECC268] group-hover:text-[#041437] flex items-center justify-center transition-colors">
                        <BookOpen className="w-5 h-5" />
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#B68222] group-hover:text-[#ECC268]">
                        01
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#041437] group-hover:text-white mt-4">
                      University Law
                    </h3>
                    <p className="text-xs text-slate-600 group-hover:text-slate-300 mt-1 font-mono-tabular">
                      {universityCourses.length} LL.B. Modules Available
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVisitorTrack('law_school');
                      navigateToCourses();
                    }}
                    className="group text-left bg-[#F9F8F5] hover:bg-[#041437] border border-slate-200 hover:border-[#041437] rounded-2xl p-5 transition-all duration-200 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#041437] group-hover:bg-[#ECC268] text-[#ECC268] group-hover:text-[#041437] flex items-center justify-center transition-colors">
                        <GraduationCap className="w-5 h-5" />
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#B68222] group-hover:text-[#ECC268]">
                        02
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#041437] group-hover:text-white mt-4">
                      Law School
                    </h3>
                    <p className="text-xs text-slate-600 group-hover:text-slate-300 mt-1 font-mono-tabular">
                      {lawSchoolCourses.length} Bar Finals Courses
                    </p>
                  </button>

                  <div className="bg-[#F9F8F5] border border-slate-200 rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#041437] text-[#ECC268] flex items-center justify-center">
                        <PlayCircle className="w-5 h-5" />
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#B68222]">
                        FREE
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#041437] mt-4">
                      Intro Previews
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Watch Lesson 1 complimentary before enrolling
                    </p>
                  </div>

                  <div className="bg-[#F9F8F5] border border-slate-200 rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#041437] text-[#ECC268] flex items-center justify-center">
                        <ShieldCheck className="w-5 h-5" />
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#B68222]">
                        1-DEVICE
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#041437] mt-4">
                      Protected Streams
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Non-downloadable playback &amp; single-login lock
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Interactive Course Catalog Sections */}
            <section id="catalog" className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10 sm:space-y-14">
              {/* Structured Filter & Search Control Bar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#041437] shrink-0">
                    Visiting as:
                  </span>
                  <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setVisitorTrack('all')}
                      className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        visitorTrack === 'all'
                          ? 'bg-[#041437] text-[#ECC268] shadow-xs'
                          : 'text-slate-600 hover:text-[#041437]'
                      }`}
                    >
                      All Tracks
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitorTrack('university')}
                      className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        visitorTrack === 'university'
                          ? 'bg-[#041437] text-[#ECC268] shadow-xs'
                          : 'text-slate-600 hover:text-[#041437]'
                      }`}
                    >
                      University Student
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitorTrack('law_school')}
                      className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        visitorTrack === 'law_school'
                          ? 'bg-[#041437] text-[#ECC268] shadow-xs'
                          : 'text-slate-600 hover:text-[#041437]'
                      }`}
                    >
                      Law School Student
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                  <span className="text-xs font-mono-tabular text-slate-500 whitespace-nowrap">
                    Showing {filteredCourses.length} course{filteredCourses.length === 1 ? '' : 's'}
                  </span>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search courses, subjects, or tutors..."
                      className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-[#F9F8F5] focus:bg-white focus:outline-none focus:border-[#041437]"
                    />
                  </div>
                </div>
              </div>

              {/* Section 1: University Law */}
              {(visitorTrack === 'all' || visitorTrack === 'university') && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-[#041437]/10 pb-4">
                    <div className="flex items-start gap-3.5">
                      <span className="w-10 h-10 rounded-xl bg-[#041437] text-[#ECC268] font-mono-tabular text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                        01
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-[#B68222] uppercase tracking-widest">
                          Undergraduate Curriculum
                        </p>
                        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#041437] mt-0.5">
                          University Law
                        </h2>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 max-w-md sm:text-right">
                      Foundational LL.B. modules, doctrinal mastery, and academic problem-question walkthroughs
                    </p>
                  </div>

                  {universityCourses.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-sm text-slate-500">
                      No University Law courses match your current search.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {universityCourses.map((course) => (
                        <CourseCard
                          key={course.id}
                          course={course}
                          isEnrolled={enrolledCourseIds.has(course.id)}
                          onOpenCourse={openCourse}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Section 2: Law School */}
              {(visitorTrack === 'all' || visitorTrack === 'law_school') && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-[#041437]/10 pb-4">
                    <div className="flex items-start gap-3.5">
                      <span className="w-10 h-10 rounded-xl bg-[#041437] text-[#ECC268] font-mono-tabular text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                        02
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-[#B68222] uppercase tracking-widest">
                          Vocational Bar Preparation
                        </p>
                        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#041437] mt-0.5">
                          Law School
                        </h2>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 max-w-md sm:text-right">
                      Bar finals readiness, courtroom drafting, corporate practice, and ethical advocacy
                    </p>
                  </div>

                  {lawSchoolCourses.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-sm text-slate-500">
                      No Law School courses match your current search.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {lawSchoolCourses.map((course) => (
                        <CourseCard
                          key={course.id}
                          course={course}
                          isEnrolled={enrolledCourseIds.has(course.id)}
                          onOpenCourse={openCourse}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* LAWSTEAD Study Suite & Platform Integrity Band */}
            <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pb-6">
              <div className="bg-gradient-to-br from-[#031330] via-[#041437] to-[#0E2447] text-white rounded-3xl p-6 sm:p-10 border border-[#1E3B68] space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#ECC268]">
                      Complete Study Companion
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      Everything Built to Keep You Steady for the Bar
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md">
                    Pair recorded lectures with verified mentors, AI doctrinal guidance, and peer outcomes.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('mentors');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group text-left bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#ECC268]/50 rounded-2xl p-6 transition-all cursor-pointer flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <span className="w-10 h-10 rounded-xl bg-[#ECC268] text-[#041437] flex items-center justify-center">
                        <Users className="w-5 h-5" />
                      </span>
                      <h3 className="font-display text-xl font-semibold text-white">
                        LAWSTEAD Mentors
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Explore profiles of senior law lecturers and practicing litigation counsel teaching across both tracks.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ECC268]">
                      Meet Faculty
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('ai');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group text-left bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#ECC268]/50 rounded-2xl p-6 transition-all cursor-pointer flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <span className="w-10 h-10 rounded-xl bg-[#ECC268] text-[#041437] flex items-center justify-center">
                        <BrainCircuit className="w-5 h-5" />
                      </span>
                      <h3 className="font-display text-xl font-semibold text-white">
                        LAWSTEAD A.I
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Structure IRAC problem-question outlines, verify statutory procedures, and revise Bar Finals checklists.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ECC268]">
                      Launch A.I Study Mode
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('reviews');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group text-left bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#ECC268]/50 rounded-2xl p-6 transition-all cursor-pointer flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <span className="w-10 h-10 rounded-xl bg-[#ECC268] text-[#041437] flex items-center justify-center">
                        <Star className="w-5 h-5 fill-current" />
                      </span>
                      <h3 className="font-display text-xl font-semibold text-white">
                        Ratings &amp; Reviews
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Read verified student ratings from University LL.B. and Nigerian Law School candidates.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ECC268]">
                      Read Student Reviews
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 border-t border-white/10">
                  <span className="inline-flex items-center gap-2 pt-3">
                    <Lock className="w-3.5 h-3.5 text-[#ECC268]" />
                    Single-device active login enforcement
                  </span>
                  <span className="inline-flex items-center gap-2 pt-3">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#ECC268]" />
                    Non-downloadable stream protection
                  </span>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'course' && selectedCourse && (
          <CourseDetailView
            course={selectedCourse}
            seededLessons={seededLessonsByCourse[selectedCourse.id]}
            userProfile={sessionConfirmed ? userProfile : null}
            viewerEmail={firebaseUser?.email || null}
            enrollment={enrollments.find((e) => e.courseId === selectedCourse.id) || null}
            sessionId={sessionId}
            onBack={() => setActiveTab('home')}
            onRequireSignIn={() => {
              setAuthModalMode('signin');
              setAuthModalOpen(true);
            }}
            onSessionInvalidated={handleSessionInvalidated}
          />
        )}

        {activeTab === 'my_learning' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
            <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Student Library</p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#081426] mt-1">
                  My Enrolled Courses
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="min-h-[44px] sm:min-h-0 self-start sm:self-auto inline-flex items-center text-sm font-medium text-[#13294B] hover:text-[#081426] whitespace-nowrap"
              >
                Browse More Courses
              </button>
            </div>

            {enrolledCoursesList.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 text-center space-y-4">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600">
                  You have not purchased any courses yet. Preview free course introductions on the catalog and enroll anytime.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#081426] text-white text-xs font-semibold hover:bg-[#13294B]"
                >
                  Explore LAW STEAD Catalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {enrolledCoursesList.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    isEnrolled={true}
                    onOpenCourse={openCourse}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'tutor_studio' && userProfile && sessionConfirmed && (
          <TutorStudio
            userProfile={userProfile}
            sessionId={sessionId}
            onOpenCourse={openCourse}
            onSessionInvalidated={handleSessionInvalidated}
          />
        )}

        {activeTab === 'mentors' && (
          <MentorsSection
            courses={allCourses}
            onOpenCourse={openCourse}
            onExploreTrack={(sec) => {
              setVisitorTrack(sec);
              navigateToCourses();
            }}
          />
        )}

        {activeTab === 'ai' && <LawsteadAISection currentTrack={visitorTrack} />}

        {activeTab === 'reviews' && (
          <ReviewsSection
            courses={allCourses}
            defaultReviewerName={userProfile?.displayName || ''}
          />
        )}

        {activeTab === 'about' && (
          <AboutSection
            onExploreSection={(sec) => {
              setVisitorTrack(sec);
              navigateToCourses();
            }}
          />
        )}

        {activeTab === 'contact' && (
          <ContactSection
            currentTrack={visitorTrack}
            defaultName={userProfile?.displayName || ''}
            defaultEmail={firebaseUser?.email || ''}
          />
        )}
      </main>

      {/* Deep Navy Footer matching LAWSTEAD Aesthetic */}
      <footer className="bg-[#031330] text-slate-300 border-t border-[#162B4D] mt-10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-xs">
          <div className="flex items-center gap-3">
            <BrandCrest className="w-8 h-8 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-sans text-sm font-bold text-white tracking-wide">LAWSTEAD</p>
              <p className="text-slate-400">
                University Law &amp; Law School Education · Protected Stream-Only Lectures
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <button
              type="button"
              onClick={() => {
                setVisitorTrack('university');
                navigateToCourses();
              }}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              University Law
            </button>
            <button
              type="button"
              onClick={() => {
                setVisitorTrack('law_school');
                navigateToCourses();
              }}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              Law School
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mentors')}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              Mentors
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              LAWSTEAD A.I
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              Reviews
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contact')}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center hover:text-[#ECC268] transition-colors cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </div>
      </footer>

      {/* Auth / Onboarding Modal */}
      <AuthModal
        open={authModalOpen}
        mode={authModalMode}
        initialTrack={visitorTrack === 'law_school' ? 'law_school' : 'university'}
        defaultDisplayName={firebaseUser?.displayName || ''}
        defaultEmail={firebaseUser?.email || ''}
        busy={authBusy}
        error={authError}
        onClose={() => setAuthModalOpen(false)}
        onEmailPasswordLogin={(method, identifier, pwd) =>
          void handleEmailPasswordLogin(method, identifier, pwd)
        }
        onEmailPasswordSignUp={(intake) => void handleEmailPasswordSignUp(intake)}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onCompleteOnboarding={(intake) => void handleCompleteOnboarding(intake)}
      />

      {/* Single-Session Conflict / Kickout Modal */}
      <SingleSessionModal
        conflictInfo={sessionConflict ? { deviceLabel: sessionConflict.deviceLabel } : null}
        kickedMessage={kickedMessage}
        busy={authBusy}
        onCancelConflict={() => void handleCancelConflict()}
        onTakeOverSession={() => void handleTakeOverSession()}
        onDismissKicked={() => setKickedMessage(null)}
      />
    </div>
  );
}
