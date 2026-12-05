-- Promoted to supabase/migrations/20261182_expand_push_kinds_bulletin_submissions.sql for local/CI.
-- Run this file in Supabase SQL Editor on remote if that migration has not been applied.

-- Expand push notification_kind for community bulletin submissions:
-- bulletin.submission_admin (a family or staff member sent a post for review)
-- and bulletin.submission_reviewed (the author hears it was approved/declined).
alter table public.push_notification_deliveries
  drop constraint if exists push_notification_deliveries_notification_kind_check;

alter table public.push_notification_deliveries
  add constraint push_notification_deliveries_notification_kind_check
  check (
    notification_kind is null
    or notification_kind in (
      'message.new',
      'committee.join_request_admin',
      'committee.join_approved',
      'committee.task_assigned',
      'committee.message_posted',
      'committee.workspace_resource',
      'committee.workspace_event',
      'committee.workspace_task',
      'bulletin.published',
      'gallery.photos_uploaded',
      'newsletter.published',
      'attendance.present',
      'attendance.pickup',
      'staff_hours.adjustment_reviewed',
      'classroom_signup.reminder',
      'bulletin.submission_admin',
      'bulletin.submission_reviewed'
    )
  );
