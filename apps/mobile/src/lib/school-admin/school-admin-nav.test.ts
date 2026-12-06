import {
  resolveSchoolAdminNativeRoute,
  schoolAdminBulletinRoute,
  schoolAdminFridayBranchRoute,
  schoolAdminMessageThreadRoute,
  schoolAdminMessagesRoute,
  schoolAdminSubmissionsRoute,
} from '@/lib/school-admin/school-admin-nav';

const slug = 'rooted-meadows';

describe('resolveSchoolAdminNativeRoute', () => {
  it('maps submissions list', () => {
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/admissions/submissions`)).toBe(
      `/school-admin/${slug}/admissions/submissions`,
    );
  });

  it('maps submissions with applicationId query', () => {
    expect(
      resolveSchoolAdminNativeRoute(
        slug,
        `/school/${slug}/admin/admissions/submissions?applicationId=app-1`,
      ),
    ).toBe(`/school-admin/${slug}/admissions/submissions/app-1`);
  });

  it('maps submissions with application query', () => {
    expect(
      resolveSchoolAdminNativeRoute(
        slug,
        `/school/${slug}/admin/admissions/submissions?application=app-2`,
      ),
    ).toBe(`/school-admin/${slug}/admissions/submissions/app-2`);
  });

  it('maps messages, schedule, bulletin, and attendance', () => {
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/messages`)).toBe(
      schoolAdminMessagesRoute(slug),
    );
    expect(
      resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/messages?thread=thread-1`),
    ).toBe(schoolAdminMessageThreadRoute(slug, 'thread-1'));
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/schedule`)).toBe(
      `/school-admin/${slug}/more/schedule`,
    );
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/schedule?tab=shadow`)).toBe(
      `/school-admin/${slug}/more/schedule?tab=shadow`,
    );
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/schedule?tab=unknown`)).toBe(
      `/school-admin/${slug}/more/schedule`,
    );
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/bulletin`)).toBe(
      `/school-admin/${slug}/more/bulletin`,
    );
    expect(
      resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/bulletin?view=pending&post=post-1`),
    ).toBe(`/school-admin/${slug}/more/bulletin?tab=pending&post=post-1`);
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/bulletin?view=settings`)).toBe(
      `/school-admin/${slug}/more/bulletin?tab=settings`,
    );
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/bulletin?view=nope`)).toBe(
      `/school-admin/${slug}/more/bulletin`,
    );
    expect(
      resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/my_school/attendance`),
    ).toBe(`/school-admin/${slug}/more/attendance`);
  });

  it('maps students routes', () => {
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/students`)).toBe(
      `/school-admin/${slug}/students`,
    );
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/my_school/students`)).toBe(
      `/school-admin/${slug}/students`,
    );
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/students/stu-1`)).toBe(
      `/school-admin/${slug}/students/stu-1`,
    );
  });

  it('maps friday branch admin route', () => {
    expect(
      resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/my_school/friday_branch`),
    ).toBe(schoolAdminFridayBranchRoute(slug));
  });

  it('returns null for web-only destinations', () => {
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/admissions/programs`)).toBeNull();
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/admissions/payments`)).toBeNull();
    expect(resolveSchoolAdminNativeRoute(slug, `/school/${slug}/admin/tuition`)).toBeNull();
  });
});

describe('schoolAdminSubmissionsRoute', () => {
  it('builds the native submissions route', () => {
    expect(schoolAdminSubmissionsRoute(slug)).toBe(`/school-admin/${slug}/admissions/submissions`);
  });
});

describe('schoolAdminBulletinRoute', () => {
  it('builds the Bulletin route with an optional tab and review deep link', () => {
    expect(schoolAdminBulletinRoute(slug)).toBe(`/school-admin/${slug}/more/bulletin`);
    expect(schoolAdminBulletinRoute(slug, { tab: 'posts' })).toBe(`/school-admin/${slug}/more/bulletin`);
    expect(schoolAdminBulletinRoute(slug, { tab: 'pending' })).toBe(`/school-admin/${slug}/more/bulletin?tab=pending`);
    expect(schoolAdminBulletinRoute(slug, { tab: 'pending', postId: 'post 1' })).toBe(
      `/school-admin/${slug}/more/bulletin?tab=pending&post=post+1`,
    );
  });
});
