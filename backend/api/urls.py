from django.conf import settings
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

# SEO module imports (isolated layer)
from .seo.views import (
    robots_txt_view,
    page_metadata_view,
    schema_organization_view,
    schema_website_view,
    schema_faq_view,
    schema_startup_view,
    programmatic_metadata_view,
)
from .seo.sitemap import (
    sitemap_index_view,
    sitemap_static_view,
    sitemap_startups_view,
    sitemap_collaboration_view,
    sitemap_marketplace_view,
    sitemap_programmatic_view,
)

# URL patterns for the API
urlpatterns = [
	# Home endpoint
	path('', views.home, name='home'),
	
	# Authentication endpoints
	path('check-username', views.CheckUsernameView.as_view(), name='check_username'),
	path('check-email', views.CheckEmailView.as_view(), name='check_email'),
	path('auth/google-verify', views.GoogleVerifyView.as_view(), name='google_verify'),
	path('signup', views.SignupView.as_view(), name='signup'),
	path('auth/login', views.LoginView.as_view(), name='login'),
	path('auth/refresh', views.RefreshTokenView.as_view(), name='refresh_token'),
	path('auth/forget-password', views.forget_password, name='forget_password'),
	path('auth/send-verification-code', views.SendVerificationCodeView.as_view(), name='send_verification_code'),
	path('auth/verify', views.VerifyEmailView.as_view(), name='verify_email'),
	path('auth/logout', views.logout, name='logout'),
	
	# Startup management endpoints
	path('api/startups', views.StartupCreateView.as_view(), name='startup_create'),
	path('api/startups/<uuid:pk>', views.StartupDetailView.as_view(), name='startup_detail'),
	path('api/marketplace', views.MarketplaceListView.as_view(), name='marketplace_list'),
	path('api/collaborations', views.CollaborationListView.as_view(), name='collaboration_list'),
	
	# Collaboration endpoints
	path('api/collaborations/<uuid:pk>/apply', views.ApplyForCollaborationView.as_view(), name='apply_collaboration'),
	path('api/users/applications', views.UserApplicationsView.as_view(), name='user_applications'),
	# Entrepreneur application management
	path('api/startups/<uuid:pk>/applications', views.StartupApplicationsView.as_view(), name='startup_applications'),
	path('api/applications/<uuid:pk>/approve', views.ApproveApplicationView.as_view(), name='approve_application'),
	path('api/applications/<uuid:pk>/decline', views.DeclineApplicationView.as_view(), name='decline_application'),

	# UC5: Positions management
	path('api/positions', views.AllPositionsView.as_view(), name='all_positions'),  # List all available positions
	path('api/startups/<uuid:pk>/positions', views.StartupPositionsView.as_view(), name='startup_positions'),
	path('api/positions/<uuid:pk>', views.PositionDetailView.as_view(), name='position_detail'),
	path('api/positions/<uuid:pk>/applications', views.PositionApplicationsView.as_view(), name='position_applications'),
	path('api/positions/<uuid:pk>/close', views.ClosePositionView.as_view(), name='position_close'),
	path('api/positions/<uuid:pk>/open', views.OpenPositionView.as_view(), name='position_open'),

	# UC6: Notifications
	path('api/notifications', views.notification_list_view, name='notifications_list'),
	path('api/notifications/<uuid:pk>/read', views.MarkNotificationReadView.as_view(), name='notification_mark_read'),
	path('api/notifications/read-all', views.mark_all_notifications_read, name='notifications_mark_all_read'),

	# UC7: Investor engagement
	path('api/users/favorites', views.UserFavoritesView.as_view(), name='user_favorites'),
	path('api/startups/<uuid:pk>/favorite', views.ToggleFavoriteView.as_view(), name='toggle_favorite'),
	path('api/users/interests', views.UserInterestsView.as_view(), name='user_interests'),
	path('api/startups/<uuid:pk>/interests', views.StartupInterestsView.as_view(), name='startup_interests'),
	path('api/startups/<uuid:pk>/interest', views.ExpressInterestView.as_view(), name='express_interest'),
	path('api/startups/<uuid:pk>/convert-to-marketplace', views.ConvertToMarketplaceView.as_view(), name='convert_to_marketplace'),
	
	# User management endpoints
	path('api/users/startups', views.UserStartupsView.as_view(), name='user_startups'),
	path('api/users/startups/with-applications', views.UserStartupsWithApplicationsView.as_view(), name='user_startups_with_applications'),
	
	# People / Collaborator Network - public profiles directory
	path('api/people', views.PublicPeopleListView.as_view(), name='public_people_list'),
	path('api/people/<uuid:user_id>/view', views.record_profile_view, name='record_profile_view'),

	# Statistics endpoints
	path('api/stats', views.platform_stats, name='platform_stats'),
	
	# Search endpoints
	path('api/search', views.SearchView.as_view(), name='search'),
	
	# ==================== NEW MISSING ENDPOINTS ====================
	
	# Messaging endpoints
	path('api/messages', views.ConversationListView.as_view(), name='conversations_list'),
	path('api/messages/<uuid:pk>', views.ConversationDetailView.as_view(), name='conversation_detail'),
	path('api/messages/<uuid:conversation_id>/messages', views.MessageListView.as_view(), name='messages_list'),
	path('api/messages/users/online', views.get_online_users, name='online_users'),

	# Presence endpoints
	path('api/presence/heartbeat', views.presence_heartbeat, name='presence_heartbeat'),
	path('api/presence/online-users', views.presence_online_users, name='presence_online_users'),
	path('api/presence/all-users', views.presence_all_users, name='presence_all_users'),
	path('api/presence/user/<uuid:user_id>', views.presence_user, name='presence_user'),
	
	# User profile management
	path('api/users/profile', views.UserProfileView.as_view(), name='user_profile'),
	path('api/users/profile-detail', views.UserProfileDetailView.as_view(), name='user_profile_detail'),
	path('api/users/profile-data', views.ProfileDataView.as_view(), name='user_profile_data'),
	path('account/<str:token>', views.get_account_by_token, name='account_by_token'),
	
	# File upload endpoints
	path('api/upload', views.FileUploadView.as_view(), name='file_upload'),
	path('api/upload/resume', views.upload_resume, name='upload_resume'),
	path('api/upload/startup-image', views.upload_startup_image, name='upload_startup_image'),
	path('api/upload/profile-picture', views.upload_profile_picture, name='upload_profile_picture'),
	path('api/uploads', views.FileUploadListView.as_view(), name='file_uploads_list'),
	
	# Onboarding and interaction endpoints (preserved for future model training)
	path('api/onboarding/preferences', views.OnboardingPreferencesView.as_view(), name='onboarding_preferences'),
	path('api/startups/<uuid:pk>/like', views.like_startup, name='like_startup'),
	path('api/startups/<uuid:pk>/unlike', views.unlike_startup, name='unlike_startup'),
	path('api/startups/<uuid:pk>/dislike', views.dislike_startup, name='dislike_startup'),
	path('api/startups/<uuid:pk>/undislike', views.undislike_startup, name='undislike_startup'),
	path('api/startups/<uuid:pk>/interaction-status', views.startup_interaction_status, name='startup_interaction_status'),

	# ==================== SEO ISOLATED LAYER ====================
	# Robots & Sitemaps
	path('robots.txt', robots_txt_view, name='robots_txt'),
	path('sitemap.xml', sitemap_index_view, name='sitemap_index'),
	path('sitemap-static.xml', sitemap_static_view, name='sitemap_static'),
	path('sitemap-startups.xml', sitemap_startups_view, name='sitemap_startups'),
	path('sitemap-collaboration.xml', sitemap_collaboration_view, name='sitemap_collaboration'),
	path('sitemap-marketplace.xml', sitemap_marketplace_view, name='sitemap_marketplace'),
	path('sitemap-programmatic.xml', sitemap_programmatic_view, name='sitemap_programmatic'),

	# Metadata & Structured Data API
	path('api/seo/metadata', page_metadata_view, name='seo_metadata'),
	path('api/seo/schema/organization', schema_organization_view, name='seo_schema_org'),
	path('api/seo/schema/website', schema_website_view, name='seo_schema_website'),
	path('api/seo/schema/faq', schema_faq_view, name='seo_schema_faq'),
	path('api/seo/schema/startup/<uuid:pk>', schema_startup_view, name='seo_schema_startup'),
	path('api/seo/programmatic', programmatic_metadata_view, name='seo_programmatic_meta'),
	# ==================== ADMIN PORTAL ====================
	path('api/portal/stats', views.AdminStatsView.as_view(), name='admin_stats'),
	path('api/portal/startups', views.AdminStartupListView.as_view(), name='admin_startups'),
	path('api/portal/startups/<uuid:pk>/verify', views.AdminVerifyStartupView.as_view(), name='admin_verify_startup'),
	path('api/portal/startups/<uuid:pk>/detail', views.AdminStartupDetailView.as_view(), name='admin_startup_detail'),
	path('api/portal/startups/<uuid:pk>/delete', views.AdminDeleteStartupView.as_view(), name='admin_delete_startup'),
	path('api/portal/users', views.AdminUserListView.as_view(), name='admin_users'),
	path('api/portal/users/<uuid:pk>/delete', views.AdminDeleteUserView.as_view(), name='admin_delete_user'),
]

# Debug-only endpoints. They echo cookies and the session id back in the
# response body, which would hand an HttpOnly session cookie to any script on
# the page, so they must never be routable in production.
if settings.DEBUG:
	urlpatterns += [
		path('auth/test', views.auth_test, name='auth_test'),
		path('auth/cookie-test', views.cookie_test, name='cookie_test'),
	]

