export const criticalAuthResources = {
  en: {
    meta: {
      appTitle: 'Naab',
      appDescription:
        'Naab - Complete system for managing dental clinics and medical centers. Manage appointments, patients, invoices, and treatment plans with ease and professionalism.'
    },
    common: {
      tooltips: {
        changeLanguage: 'Change language'
      }
    },
    authLegalFooter: {
      prefix: 'By continuing, you agree to the',
      policyLabel: 'Privacy Policy and Terms of Use'
    },
    signIn: {
      pageHeader: {
        title: 'Welcome back',
        subtitle: 'Log in to continue.'
      },
      formContent: {
        emailLabel: 'Email',
        passwordLabel: 'Password',
        emailPlaceholder: 'Email',
        passwordPlaceholder: 'Password',
        forgotPassword: 'Forgot password?',
        submitButton: 'Login',
        separator: 'OR',
        googleButton: 'Continue with Google',
        googleLogoAlt: 'Google logo'
      },
      formFooter: {
        accountPrompt: "Don't have an account?",
        actionLink: 'Sign up'
      },
      validation: {
        emailRequired: 'Please enter your email',
        emailInvalid: 'Invalid email address',
        passwordRequired: 'Please enter your password'
      }
    },
    errors: {
      oauth: {
        access_denied: 'You cancelled the login process. Please try again.',
        invalid_request: 'Invalid login request. Please try again.',
        server_error:
          'Login is temporarily unavailable. Please try again later.',
        temporarily_unavailable:
          'Login is temporarily unavailable. Please try again later.',
        default: 'Login failed. Please try again.'
      },
      convex: {
        ACCOUNT_DISABLED: 'This account has been disabled.'
      },
      codes: {
        INVALID_CREDENTIALS: 'Invalid email or password. Please try again.',
        ACCOUNT_DISABLED: 'This account has been disabled.',
        INVALID_EMAIL_OR_PASSWORD:
          'Invalid email or password. Please try again.',
        INVALID_PASSWORD: 'Invalid password. Please try again.',
        USER_EMAIL_NOT_FOUND: 'No account found with this email address.',
        NO_ACTIVE_ORGANIZATION:
          'No organization selected. Please select a clinic.'
      },
      permissionDenied: "You don't have permission to access this page.",
      pageAccessRevoked: 'You no longer have access to this page.',
      default: 'An error occurred. Please try again.'
    }
  },
  ar: {
    meta: {
      appTitle: 'ناب',
      appDescription:
        'نـاب - نظام متكامل لإدارة عيادات الأسنان والمراكز الطبية. إدارة المواعيد والمرضى والفواتير وخطط العلاج بسهولة واحترافية.'
    },
    common: {
      tooltips: {
        changeLanguage: 'تغيير اللغة'
      }
    },
    authLegalFooter: {
      prefix: 'بالمتابعة، فإنك توافق على',
      policyLabel: 'سياسة الخصوصية وسياسة الاستخدام'
    },
    signIn: {
      pageHeader: {
        title: 'مرحباً بعودتك',
        subtitle: 'سجل الدخول للمتابعة.'
      },
      formContent: {
        emailLabel: 'البريد الإلكتروني',
        passwordLabel: 'كلمة المرور',
        emailPlaceholder: 'أدخل البريد الإلكتروني',
        passwordPlaceholder: 'أدخل كلمة المرور',
        forgotPassword: 'نسيت كلمة المرور؟',
        submitButton: 'تسجيل الدخول',
        separator: 'أو',
        googleButton: 'متابعة باستخدام جوجل',
        googleLogoAlt: 'شعار جوجل'
      },
      formFooter: {
        accountPrompt: 'ليس لديك حساب؟',
        actionLink: 'إنشاء حساب'
      },
      validation: {
        emailRequired: 'الرجاء إدخال بريدك الإلكتروني',
        emailInvalid: 'عنوان البريد الإلكتروني غير صالح',
        passwordRequired: 'الرجاء إدخال كلمة المرور'
      }
    },
    errors: {
      oauth: {
        access_denied: 'لقد ألغيت عملية تسجيل الدخول. يرجى المحاولة مرة أخرى.',
        invalid_request: 'طلب تسجيل دخول غير صالح. يرجى المحاولة مرة أخرى.',
        server_error: 'تسجيل الدخول غير متاح مؤقتاً. يرجى المحاولة لاحقاً.',
        temporarily_unavailable:
          'تسجيل الدخول غير متاح مؤقتاً. يرجى المحاولة لاحقاً.',
        default: 'فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.'
      },
      convex: {
        ACCOUNT_DISABLED: 'تم تعطيل هذا الحساب.'
      },
      codes: {
        INVALID_CREDENTIALS: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        ACCOUNT_DISABLED: 'تم تعطيل هذا الحساب.',
        INVALID_EMAIL_OR_PASSWORD:
          'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        INVALID_PASSWORD: 'كلمة المرور غير صحيحة. يرجى المحاولة مرة أخرى.',
        USER_EMAIL_NOT_FOUND: 'لا يوجد حساب بهذا البريد الإلكتروني.',
        NO_ACTIVE_ORGANIZATION: 'لم يتم اختيار منظمة. يرجى اختيار عيادة.'
      },
      permissionDenied: 'ليس لديك صلاحية الوصول إلى هذه الصفحة.',
      pageAccessRevoked: 'لم تعد تملك صلاحية الوصول إلى هذه الصفحة.',
      default: 'حدث خطأ. يرجى المحاولة مرة أخرى.'
    }
  }
} as const;

export const criticalAppResources = {
  en: {
    meta: {
      appTitle: 'Naab',
      appDescription:
        'Naab - Complete system for managing dental clinics and medical centers. Manage appointments, patients, invoices, and treatment plans with ease and professionalism.'
    },
    common: {
      loading: 'Loading...',
      menu: 'Menu',
      newVersionAvailable: 'Update available',
      refresh: 'Refresh',
      tooltips: {
        notifications: 'Notifications',
        appUpdate: 'Update app',
        changeLanguage: 'Change language'
      }
    },
    commandPalette: {
      items: {
        dashboard: 'Dashboard',
        patients: 'Patients',
        branches: 'Branches',
        sales: 'Sales',
        clinic: 'Clinic',
        reservations: 'Reservations',
        staff: 'Staff',
        profile: 'Profile',
        settings: 'Settings',
        stock: 'Stock',
        reports: 'Reports',
        treatments: 'Treatments',
        allergies: 'Allergies',
        medicines: 'Medicines',
        families: 'Families'
      }
    },
    patients: {
      columns: {
        name: 'Patient Name',
        phone: 'Phone'
      },
      tabs: {
        all: 'All Patients',
        active: 'Active',
        inactive: 'Inactive'
      },
      action: {
        addPatient: 'Add Patient'
      },
      labels: {
        entries_one: 'patient',
        entries_other: 'patients',
        emptyMessage: 'No patients found.'
      }
    },
    sidebar: {
      globalSearch: {
        ariaLabel: 'Open command palette'
      }
    },
    settings: {
      profile: {
        noName: 'No name set',
        roles: {
          member: 'Member'
        }
      }
    },
    breadcrumbs: {
      patient: 'Patient',
      family: 'Family',
      newStock: 'New Stock Item',
      editStock: 'Edit Stock Item',
      staffMember: 'Staff Member'
    },
    errors: {
      codes: {
        NO_ACTIVE_ORGANIZATION:
          'No organization selected. Please select a clinic.'
      },
      permissionDenied: "You don't have permission to access this page.",
      pageAccessRevoked: 'You no longer have access to this page.',
      default: 'An error occurred. Please try again.'
    }
  },
  ar: {
    meta: {
      appTitle: 'ناب',
      appDescription:
        'نـاب - نظام متكامل لإدارة عيادات الأسنان والمراكز الطبية.'
    },
    common: {
      loading: 'جارٍ التحميل...',
      menu: 'القائمة',
      newVersionAvailable: 'تحديث متاح',
      refresh: 'تحديث',
      tooltips: {
        notifications: 'الإشعارات',
        appUpdate: 'تحديث التطبيق',
        changeLanguage: 'تغيير اللغة'
      }
    },
    commandPalette: {
      items: {
        dashboard: 'لوحة التحكم',
        patients: 'المرضى',
        branches: 'الفروع',
        sales: 'الفواتير',
        clinic: 'العيادة',
        reservations: 'الحجوزات',
        staff: 'الفريق',
        profile: 'الملف الشخصي',
        settings: 'الإعدادات',
        stock: 'المخزون',
        reports: 'التقارير',
        treatments: 'العلاجات',
        allergies: 'الحساسيات',
        medicines: 'الأدوية',
        families: 'العائلات'
      }
    },
    patients: {
      columns: {
        name: 'اسم المريض',
        phone: 'رقم الهاتف'
      },
      tabs: {
        all: 'جميع المرضى',
        active: 'نشط',
        inactive: 'غير نشط'
      },
      action: {
        addPatient: 'إضافة مريض'
      },
      labels: {
        entries_zero: 'مريض',
        entries_one: 'مريض',
        entries_two: 'مريضان',
        entries_few: 'مرضى',
        entries_many: 'مريض',
        entries_other: 'مريض',
        emptyMessage: 'لم يتم العثور على مرضى.'
      }
    },
    sidebar: {
      globalSearch: {
        ariaLabel: 'فتح لوحة الأوامر'
      }
    },
    settings: {
      profile: {
        noName: 'لم يتم تعيين اسم',
        roles: {
          member: 'عضو'
        }
      }
    },
    breadcrumbs: {
      patient: 'المريض',
      family: 'العائلة',
      newStock: 'صنف مخزون جديد',
      editStock: 'تعديل صنف المخزون',
      staffMember: 'عضو الفريق'
    },
    errors: {
      codes: {
        NO_ACTIVE_ORGANIZATION: 'لم يتم اختيار منظمة. يرجى اختيار عيادة.'
      },
      permissionDenied: 'ليس لديك صلاحية الوصول إلى هذه الصفحة.',
      pageAccessRevoked: 'لم تعد تملك صلاحية الوصول إلى هذه الصفحة.',
      default: 'حدث خطأ. يرجى المحاولة مرة أخرى.'
    }
  }
} as const;
