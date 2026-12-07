"""Read-only dashboard aggregates. Never probe targets, sync mail or reconcile jobs."""
from datetime import UTC, datetime, time, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import String, cast, distinct, func, select, case

from domaincheck.infrastructure.db.models import (
    Artifact, AuditEvent, CaseSource, Check, CloudflareRecord, Delivery, DeliveryAttempt, Job, JobItem,
    PreviewPlan, ProviderSubmission, ReviewCase, ReviewSnapshot, User,
)

FEATURES = {
    'check_domain': ('check_domain.view', '/domain-check'),
    'quick_report': ('quick_report.view', '/quick-report'),
    'domain_worker': ('domain_worker.view', '/domain-worker'),
    'cloaking_review': ('cloaking_review.view', '/cloaking-review'),
    'domain_evidence_review': ('domain_evidence_review.view', '/domain-evidence-review'),
    'provider_replies': ('provider_replies.view', '/provider-replies'),
    'cloudflare_worker': ('cloudflare_worker.view', '/cloudflare-worker'),
}
ACTIVE_REVIEW = ('pending', 'failed', 'partial', 'ready', 'sending')
JOB_FEATURES = {'quick_report': 'quick_report', 'check_domain': 'check_domain',
    'browser_evidence': 'check_domain', 'domain_worker_precheck': 'domain_worker',
    'domain_worker_send': 'domain_worker'}


async def overview(session, actor, *, scope='own', days=7, user_id=None, feature=None, now=None, offset=0,
                   search='', sort='name'):
    if 'dashboard.view' not in actor.permissions:
        raise PermissionError('Permission denied')
    if scope not in {'own', 'all'} or days not in {1, 7, 30}:
        raise ValueError('Invalid dashboard range')
    if scope == 'all' and 'dashboard.view_all' not in actor.permissions:
        raise PermissionError('Permission denied')
    if scope == 'own' and user_id is not None and user_id != actor.user_id:
        raise PermissionError('Permission denied')
    if sort not in {'name', 'checked_urls', 'sent_emails', 'cloudflare_submitted', 'attention', 'active_jobs'} or len(search) > 100:
        raise ValueError('Invalid user filter')
    allowed = set(FEATURES) if scope == 'all' else {key for key, (permission, _) in FEATURES.items() if permission in actor.permissions}
    if feature is not None:
        if feature not in FEATURES: raise ValueError('Unknown workflow')
        if feature not in allowed: raise PermissionError('Permission denied')
        allowed = {feature}
    now = now or datetime.now(UTC)
    zone = ZoneInfo(actor.timezone)
    today = now.astimezone(zone).date()
    first = today - timedelta(days=days - 1)
    start = datetime.combine(first, time.min, zone).astimezone(UTC)
    end = datetime.combine(today + timedelta(days=1), time.min, zone).astimezone(UTC)
    owner = actor.user_id if scope == 'own' else user_id

    def owned(model):
        return [model.owner_user_id == owner] if owner is not None else []

    def day_of(column):
        return cast(func.timezone(actor.timezone, column), Check.business_day.type)

    # Review email deliveries are historically stored under domain_worker.
    # Preview resource type provides the actual feature boundary.
    evidence_origin = select(CaseSource.id).join(ReviewCase, (ReviewCase.id == CaseSource.case_id) &
        (ReviewCase.owner_user_id == CaseSource.owner_user_id)).where(
        CaseSource.check_id == PreviewPlan.resource_id, CaseSource.owner_user_id == Delivery.owner_user_id,
        ReviewCase.case_type == 'domain_evidence').exists()
    delivery_workflow = case(
        (Artifact.kind == 'cloaking_review:draft', 'cloaking_review'),
        ((Delivery.workflow == 'domain_worker') & evidence_origin, 'domain_evidence_review'),
        else_=Delivery.workflow,
    )
    # Use one successful checkpoint per delivery, not attempt count/updated_at.
    sent = (select(DeliveryAttempt.delivery_id.label('delivery_id'),
        DeliveryAttempt.owner_user_id.label('owner'), func.min(DeliveryAttempt.finished_at).label('sent_at'))
        .where(DeliveryAttempt.state == 'sent').group_by(DeliveryAttempt.delivery_id, DeliveryAttempt.owner_user_id).subquery())
    base_delivery = select(Delivery.id, Delivery.owner_user_id, Delivery.state, sent.c.sent_at).join(
        PreviewPlan, (PreviewPlan.id == Delivery.preview_id) & (PreviewPlan.owner_user_id == Delivery.owner_user_id)
    ).join(Artifact, (Artifact.id == PreviewPlan.draft_artifact_id) & (Artifact.owner_user_id == Delivery.owner_user_id)
    ).outerjoin(sent, (sent.c.delivery_id == Delivery.id) & (sent.c.owner == Delivery.owner_user_id)).where(
        *owned(Delivery), delivery_workflow.in_(allowed))
    visible_deliveries = base_delivery.subquery()
    sent_rows = select(visible_deliveries).where(visible_deliveries.c.state == 'sent',
        visible_deliveries.c.sent_at >= start, visible_deliveries.c.sent_at < end).subquery()
    checks = select(Check.id, Check.owner_user_id, Check.requested_url, Check.business_day).where(
        *owned(Check), Check.workflow.in_(allowed), Check.status == 'succeeded',
        Check.business_day.between(first, today)).subquery()
    cf = select(CloudflareRecord.id, CloudflareRecord.owner_user_id, CloudflareRecord.business_day).where(
        *owned(CloudflareRecord), CloudflareRecord.business_day.between(first, today),
        CloudflareRecord.state == 'SUBMITTED', 'cloudflare_worker' in allowed).subquery()
    netcraft = select(ProviderSubmission.id, ProviderSubmission.business_day).where(
        *owned(ProviderSubmission), ProviderSubmission.provider == 'netcraft', ProviderSubmission.state == 'SUBMITTED',
        ProviderSubmission.business_day.between(first, today)).subquery()
    forms = select(ReviewSnapshot.business_day, ReviewSnapshot.sanitized_state['state'].astext.label('state')).where(
        *owned(ReviewSnapshot), ReviewSnapshot.feature == 'form_task', ReviewSnapshot.business_day.between(first, today)).subquery()
    metrics = {}
    if allowed & {'check_domain', 'quick_report', 'domain_worker'}:
        metrics['checked_urls'] = int(await session.scalar(select(func.count(distinct(checks.c.requested_url)))) or 0)
        metrics['check_runs'] = int(await session.scalar(select(func.count()).select_from(checks)) or 0)
    if allowed & {'domain_worker', 'cloaking_review', 'domain_evidence_review', 'provider_replies'}:
        metrics['sent_emails'] = int(await session.scalar(select(func.count()).select_from(sent_rows)) or 0)
        for state in ('failed', 'unknown'):
            metrics[state + '_deliveries'] = int(await session.scalar(select(func.count()).select_from(visible_deliveries).where(
                visible_deliveries.c.state == state)) or 0)
    if 'cloudflare_worker' in allowed:
        metrics['cloudflare_submitted'] = int(await session.scalar(select(func.count()).select_from(cf)) or 0)
    if 'quick_report' in allowed:
        metrics['netcraft_submitted'] = int(await session.scalar(select(func.count()).select_from(netcraft)) or 0)
        # Only project the state, never load task payloads/capabilities.
        form_counts = dict((await session.execute(select(forms.c.state, func.count()).group_by(forms.c.state))).all())
        metrics['forms_created'] = sum(form_counts.values())
        metrics['forms_filled'] = form_counts.get('FILLED', 0)

    trend = {str(first + timedelta(days=i)): {'date': str(first + timedelta(days=i))} for i in range(days)}
    sent_day = day_of(sent_rows.c.sent_at)
    series = [
        ('checked_urls', select(checks.c.business_day, func.count(distinct(checks.c.requested_url))).group_by(checks.c.business_day)),
        ('check_runs', select(checks.c.business_day, func.count()).group_by(checks.c.business_day)),
        ('sent_emails', select(sent_day, func.count()).group_by(sent_day)),
        ('cloudflare_submitted', select(cf.c.business_day, func.count()).group_by(cf.c.business_day)),
        ('netcraft_submitted', select(netcraft.c.business_day, func.count()).group_by(netcraft.c.business_day)),
        ('forms_created', select(forms.c.business_day, func.count()).group_by(forms.c.business_day)),
        ('forms_filled', select(forms.c.business_day, func.count()).where(forms.c.state == 'FILLED').group_by(forms.c.business_day)),
    ]
    for key, statement in series:
        if key not in metrics: continue
        for point in trend.values(): point[key] = 0
        for day, count in await session.execute(statement):
            if str(day) in trend: trend[str(day)][key] = count

    pending = []
    for kind, name in [('cloaking', 'cloaking_review'), ('domain_evidence', 'domain_evidence_review')]:
        if name not in allowed: continue
        valid_source = select(CaseSource.id).join(Check, (Check.id == CaseSource.check_id) &
            (Check.owner_user_id == CaseSource.owner_user_id)).where(
            CaseSource.case_id == ReviewCase.id, CaseSource.owner_user_id == ReviewCase.owner_user_id,
            Check.workflow == 'domain_worker', Check.status == 'succeeded', Check.business_day == today,
            Check.result['recipients'][0].astext.is_not(None),
            Check.result['disposition'].astext.in_(['cloaking_review'] if kind == 'cloaking' else ['evidence_review', 'ready'])
        ).exists()
        count = await session.scalar(select(func.count()).select_from(ReviewCase).where(
            *owned(ReviewCase), ReviewCase.case_type == kind, ReviewCase.business_day == today,
            ReviewCase.state.in_(ACTIVE_REVIEW), valid_source))
        pending.append({'feature': name, 'count': int(count or 0), 'href': FEATURES[name][1]})

    last_sync = None
    if 'provider_replies' in allowed:
        # Use the same reply ledger/preview binding, without opening private bodies.
        replied = select(Delivery.id).join(PreviewPlan, (PreviewPlan.id == Delivery.preview_id) &
            (PreviewPlan.owner_user_id == Delivery.owner_user_id)).where(
                Delivery.owner_user_id == ReviewCase.owner_user_id, PreviewPlan.resource_id == ReviewCase.id,
                PreviewPlan.resource_type == 'review_case', Delivery.workflow == 'provider_replies',
                Delivery.state.in_(['sent', 'sending', 'unknown'])).exists()
        count = await session.scalar(select(func.count()).select_from(ReviewCase).join(ReviewSnapshot,
            (ReviewSnapshot.context_key == cast(ReviewCase.id, String)) &
            (ReviewSnapshot.owner_user_id == ReviewCase.owner_user_id)).where(
            *owned(ReviewCase), ReviewCase.case_type == 'provider_reply', ReviewSnapshot.feature == 'provider_replies',
            ReviewCase.business_day == today, ReviewSnapshot.sanitized_state['needs_reply'].astext == 'true',
            ReviewSnapshot.sanitized_state['provider'].astext == 'cloudflare',
            func.coalesce(ReviewSnapshot.sanitized_state['sent_match_id'].astext, '') == '', ~replied))
        pending.append({'feature': 'provider_replies', 'count': int(count or 0), 'href': '/provider-replies'})
        last_sync = await session.scalar(select(func.max(AuditEvent.occurred_at)).where(
            *owned(AuditEvent), AuditEvent.action == 'provider_replies.sync', AuditEvent.outcome == 'success'))

    active_job_filter = [*owned(Job), Job.job_type.in_([key for key, value in JOB_FEATURES.items() if value in allowed]),
        (Job.state.in_(['queued', 'running', 'stopping'])) |
        ((Job.state == 'stopped') & (Job.business_day == today) & (Job.result_metadata['control_mode'].astext == 'pause'))]
    job_counts = (select(Job.owner_user_id.label('owner'),
        func.count().label('active_jobs'),
        func.count().filter(Job.state == 'queued').label('queued_jobs'),
        func.count().filter(Job.state.in_(['running', 'stopping'])).label('running_jobs'),
        func.count().filter(Job.state == 'stopped').label('paused_jobs'))
        .where(*active_job_filter).group_by(Job.owner_user_id).subquery())
    activity_keys = ('active_jobs', 'queued_jobs', 'running_jobs', 'paused_jobs')
    activity_row = (await session.execute(select(*[func.coalesce(func.sum(job_counts.c[key]), 0) for key in activity_keys]))).one()
    activity = dict(zip(activity_keys, map(int, activity_row)))
    workers = []
    if any(value in allowed for value in JOB_FEATURES.values()):
        jobs = (await session.execute(select(Job, User.display_name).join(User, User.id == Job.owner_user_id).where(
            *active_job_filter
        ).order_by(Job.created_at.desc()).limit(20))).all()
        job_ids = [job.id for job, _ in jobs]
        counts = {row[0]: row[1:] for row in await session.execute(select(
            JobItem.job_id, func.count(), func.count().filter(JobItem.state.in_([
                'succeeded', 'failed', 'excluded', 'review', 'ready', 'unknown', 'submitted', 'already_submitted', 'sent', 'partial'
            ])), func.count().filter(JobItem.state == 'failed'),
            func.count().filter(JobItem.state == 'unknown')).where(JobItem.job_id.in_(job_ids)).group_by(JobItem.job_id))} if job_ids else {}
        for job, name in jobs:
            total, done, failed, unknown = counts.get(job.id, (0, 0, 0, 0))
            job_feature = JOB_FEATURES[job.job_type]
            workers.append({'id': str(job.id), 'owner_name': name, 'feature': job_feature,
                'kind': job.job_type, 'state': 'paused' if job.state == 'stopped' else job.state,
                'failed': failed, 'unknown': unknown, 'updated_at': job.heartbeat_at or job.updated_at,
                'total': total, 'completed': done, 'stale': job.state in {'running', 'stopping'} and
                    (job.heartbeat_at is None or now - job.heartbeat_at > timedelta(seconds=90)),
                'href': FEATURES[job_feature][1] if job.owner_user_id == actor.user_id and FEATURES[job_feature][0] in actor.permissions else None})
    if 'cloudflare_worker' in allowed:
        batches = (await session.execute(select(ReviewSnapshot, User.display_name).join(User, User.id == ReviewSnapshot.owner_user_id).where(
            *owned(ReviewSnapshot), ReviewSnapshot.feature == 'cloudflare_worker',
            ReviewSnapshot.sanitized_state['phase'].astext.in_(['CHECKING', 'SENDING', 'SEND_QUEUED', 'PAUSED', 'WAITING_FOR_SESSION'])
        ).order_by(ReviewSnapshot.created_at.desc()).limit(20))).all()
        cf_phase = ReviewSnapshot.sanitized_state['phase'].astext
        cf_activity = dict((await session.execute(select(cf_phase, func.count()).where(
            *owned(ReviewSnapshot), ReviewSnapshot.feature == 'cloudflare_worker',
            ReviewSnapshot.sanitized_state['phase'].astext.in_(['CHECKING', 'SENDING', 'SEND_QUEUED', 'PAUSED', 'WAITING_FOR_SESSION']))
            .group_by(cf_phase))).all())
        activity['active_jobs'] += sum(cf_activity.values())
        activity['queued_jobs'] += cf_activity.get('SEND_QUEUED', 0)
        activity['running_jobs'] += cf_activity.get('CHECKING', 0) + cf_activity.get('SENDING', 0)
        activity['paused_jobs'] += cf_activity.get('PAUSED', 0) + cf_activity.get('WAITING_FOR_SESSION', 0)
        record_ids = []
        for batch, _ in batches:
            for value in batch.sanitized_state.get('record_ids') or []:
                try: record_ids.append(UUID(value))
                except (TypeError, ValueError): continue
        records = {(row.owner_user_id, str(row.id)): row.state for row in await session.scalars(
            select(CloudflareRecord).where(*owned(CloudflareRecord), CloudflareRecord.id.in_(record_ids)))} if record_ids else {}
        for batch, name in batches:
            state = batch.sanitized_state
            heartbeat = state.get('heartbeat')
            try: stale = now - datetime.fromisoformat(heartbeat) > timedelta(seconds=90) if heartbeat else True
            except (TypeError, ValueError): stale = True
            ids = state.get('record_ids') or []
            done = len(ids) if state.get('phase') == 'CHECKING' else sum(
                records.get((batch.owner_user_id, value)) in {'SUBMITTED', 'ALREADY_SUBMITTED', 'FAILED', 'UNKNOWN', 'EXCLUDED'} for value in ids)
            workers.append({'id': str(batch.id), 'owner_name': name, 'feature': 'cloudflare_worker', 'state': state.get('phase'),
                'updated_at': batch.updated_at,
                'failed': sum(records.get((batch.owner_user_id, value)) == 'FAILED' for value in ids),
                'unknown': sum(records.get((batch.owner_user_id, value)) == 'UNKNOWN' for value in ids),
                'total': len(state.get('urls') or []), 'completed': done,
                'stale': stale and state.get('phase') in {'CHECKING', 'SENDING'},
                'href': '/cloudflare-worker' if batch.owner_user_id == actor.user_id and 'cloudflare_worker.view' in actor.permissions else None})

    users, user_total, pending_users = [], None, None
    users_filtered_total, selected_user = 0, None
    if scope == 'all':
        user_total = int(await session.scalar(select(func.count()).select_from(User)) or 0)
        pending_users = int(await session.scalar(select(func.count()).select_from(User).where(User.status == 'pending')) or 0)
        if user_id:
            person = await session.get(User, user_id)
            if person is None: raise ValueError('Unknown user')
            selected_user = {'id': str(person.id), 'name': person.display_name}
        roster_filter = [User.id == user_id] if user_id else []
        if search.strip(): roster_filter.append(User.display_name.icontains(search.strip(), autoescape=True))
        users_filtered_total = int(await session.scalar(select(func.count()).select_from(User).where(*roster_filter)) or 0)
        def grouped(source, expression, condition=None):
            query = select(source.c.owner_user_id.label('owner'), expression.label('value'))
            if condition is not None: query = query.where(condition)
            return query.group_by(source.c.owner_user_id).subquery()
        aggregates = {
            'checked_urls': grouped(checks, func.count(distinct(checks.c.requested_url))),
            'sent_emails': grouped(sent_rows, func.count()),
            'cloudflare_submitted': grouped(cf, func.count()),
            'failed_deliveries': grouped(visible_deliveries, func.count(), visible_deliveries.c.state == 'failed'),
            'unknown_deliveries': grouped(visible_deliveries, func.count(), visible_deliveries.c.state == 'unknown'),
        }
        cf_phase_column = ReviewSnapshot.sanitized_state['phase'].astext
        cf_jobs = select(ReviewSnapshot.owner_user_id.label('owner'), func.count().label('value'),
            func.count().filter(cf_phase_column == 'SEND_QUEUED').label('queued'),
            func.count().filter(cf_phase_column.in_(['CHECKING', 'SENDING'])).label('running'),
            func.count().filter(cf_phase_column.in_(['PAUSED', 'WAITING_FOR_SESSION'])).label('paused')).where(
            *owned(ReviewSnapshot), ReviewSnapshot.feature == 'cloudflare_worker', 'cloudflare_worker' in allowed,
            ReviewSnapshot.sanitized_state['phase'].astext.in_(['CHECKING', 'SENDING', 'SEND_QUEUED', 'PAUSED', 'WAITING_FOR_SESSION'])
        ).group_by(ReviewSnapshot.owner_user_id).subquery()
        values = {key: func.coalesce(table.c.value, 0) for key, table in aggregates.items()}
        values['active_jobs'] = func.coalesce(job_counts.c.active_jobs, 0) + func.coalesce(cf_jobs.c.value, 0)
        values['queued_jobs'] = func.coalesce(job_counts.c.queued_jobs, 0) + func.coalesce(cf_jobs.c.queued, 0)
        values['running_jobs'] = func.coalesce(job_counts.c.running_jobs, 0) + func.coalesce(cf_jobs.c.running, 0)
        values['paused_jobs'] = func.coalesce(job_counts.c.paused_jobs, 0) + func.coalesce(cf_jobs.c.paused, 0)
        values['attention'] = values['failed_deliveries'] + values['unknown_deliveries']
        statement = select(User.id, User.display_name, User.status, *[value.label(key) for key, value in values.items()])
        for table in aggregates.values(): statement = statement.outerjoin(table, table.c.owner == User.id)
        statement = statement.outerjoin(job_counts, job_counts.c.owner == User.id).outerjoin(cf_jobs, cf_jobs.c.owner == User.id)
        statement = statement.where(*roster_filter).order_by(*([values[sort].desc()] if sort != 'name' else []), User.display_name, User.id).offset(offset).limit(50)
        for row in (await session.execute(statement)).mappings():
            users.append({'id': str(row['id']), 'name': row['display_name'], 'status': row['status'],
                **{key: int(row[key]) for key in ('active_jobs', 'queued_jobs', 'running_jobs', 'paused_jobs')},
                **({ 'checked_urls': int(row['checked_urls']) } if 'checked_urls' in metrics else {}),
                **({ 'cloudflare_submitted': int(row['cloudflare_submitted']) } if 'cloudflare_submitted' in metrics else {}),
                **({key: int(row[key]) for key in ('sent_emails', 'failed_deliveries', 'unknown_deliveries', 'attention')} if 'sent_emails' in metrics else {})})

    # Audit access is independently authorized. Return no raw metadata or bodies.
    events = []
    if 'audit_logs.view' in actor.permissions and (scope == 'own' or 'audit_logs.view_all' in actor.permissions):
        for event, actor_name in await session.execute(select(AuditEvent, User.display_name).outerjoin(User, User.id == AuditEvent.actor_user_id).where(*owned(AuditEvent),
            AuditEvent.occurred_at >= start, AuditEvent.occurred_at < end).order_by(AuditEvent.occurred_at.desc(), AuditEvent.id.desc()).limit(8)):
            events.append({'id': str(event.id), 'action': event.action, 'outcome': event.outcome, 'at': event.occurred_at, 'actor_name': actor_name})
    return {'scope': scope, 'days': days, 'timezone': actor.timezone, 'start': first, 'end': today,
        'updated_at': now, 'features': sorted(allowed), 'metrics': metrics, 'trend': list(trend.values()),
        'pending': pending, 'workers': workers, 'users': users, 'user_total': user_total,
        'pending_users': pending_users, 'users_offset': offset, 'last_mail_sync': last_sync, 'events': events,
        'activity': activity, 'selected_user': selected_user, 'users_filtered_total': users_filtered_total,
        'workers_truncated': activity['active_jobs'] > len(workers)}
