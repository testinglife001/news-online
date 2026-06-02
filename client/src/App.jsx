import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./routes/ProtectedRoute";
import AdminMainLayout from "./layouts/AdminMainLayout";

const NotFound = lazy(() => import("./pages/NotFound"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const GuidanceCenter = lazy(() => import("./pages/admin/GuidanceCenter"));
const Home = lazy(() => import("./pages/Home"));
const Profile = lazy(() => import("./pages/Profile"));
const Landing = lazy(() => import("./pages/Landing"));
const Portal = lazy(() => import("./pages/Portal"));
const Magazine = lazy(() => import("./pages/Magazine"));
const PublicArticlePage = lazy(() => import("./pages/PublicArticlePage"));
const PublicArchivePage = lazy(() => import("./pages/PublicArchivePage"));
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));

const CategoryCreate = lazy(() => import("./pages/admin/categories/CategoryCreate"));
const CategoryList = lazy(() => import("./pages/admin/categories/CategoryList"));
const EditCategory = lazy(() => import("./pages/admin/categories/EditCategory"));

const SubCreate = lazy(() => import("./pages/admin/subcategories/SubCreate"));
const SubList = lazy(() => import("./pages/admin/subcategories/SubList"));
const EditSub = lazy(() => import("./pages/admin/subcategories/EditSub"));

const TagCreate = lazy(() => import("./pages/admin/tags/TagCreate"));
const TagList = lazy(() => import("./pages/admin/tags/TagList"));
const EditTags = lazy(() => import("./pages/admin/tags/EditTags"));

const ReportCreate = lazy(() => import("./pages/admin/reports/ReportCreate"));
const ReportEdit = lazy(() => import("./pages/admin/reports/ReportEdit"));
const ReportList = lazy(() => import("./pages/admin/reports/ReportList"));
const ReportsList = lazy(() => import("./pages/admin/reports/ReportsList"));
const ReportPreviewPage = lazy(() => import("./pages/admin/reports/ReportPreviewPage"));
const ReportFormCreatePage = lazy(() => import("./pages/admin/reports/ReportFormCreatePage"));
const ReportFormEditPage = lazy(() => import("./pages/admin/reports/ReportFormEditPage"));

const NewsList = lazy(() => import("./pages/admin/news/NewsList"));
const NewsCreatePage = lazy(() => import("./pages/admin/news/NewsCreatePage"));
const NewsEditPage = lazy(() => import("./pages/admin/news/NewsEditPage"));
const NewsPreviewPage = lazy(() => import("./pages/admin/news/NewsPreviewPage"));

const NavCMS = lazy(() => import("./pages/admin/navigation/NavCMS"));
const HomeCMS = lazy(() => import("./pages/admin/home/HomeCMS"));
const HomesCMS = lazy(() => import("./pages/admin/home/HomesCMS"));
const NavigationPreviewPage = lazy(() => import("./pages/admin/cms/NavigationPreviewPage"));
const HomePreviewPage = lazy(() => import("./pages/admin/cms/HomePreviewPage"));
const SeoDiscoveryCMS = lazy(() => import("./pages/admin/seo/SeoDiscoveryCMS"));
const SocialAutomationDashboard = lazy(() => import("./pages/admin/social/SocialAutomationDashboard"));
const AiNewsStudioDashboard = lazy(() => import("./pages/admin/social/AiNewsStudioDashboard"));
const IngestionReviewDashboard = lazy(() => import("./pages/admin/ingestion/IngestionReviewDashboard"));
const ArticleEditor = lazy(() => import("./pages/ArticleEditor"));
const ImageManager = lazy(() => import("./pages/ImageManager"));
const SiteSettingsPrompt = lazy(() => import("./pages/SiteSettings"));
const SitemapDashboard = lazy(() => import("./pages/SitemapDashboard"));
const CommentsList = lazy(() => import("./pages/admin/comments/CommentsList"));
const SubscriberList = lazy(() => import("./pages/admin/newsletter/SubscriberList"));
const MediaLibrary = lazy(() => import("./pages/admin/media/MediaLibrary"));
const UserList = lazy(() => import("./pages/admin/users/UserList"));
const UserCreate = lazy(() => import("./pages/admin/users/UserCreate"));
const UserEdit = lazy(() => import("./pages/admin/users/UserEdit"));
const SettingsPage = lazy(() => import("./pages/admin/settings/SettingsPage"));
const VersionsPage = lazy(() => import("./pages/admin/versions/VersionsPage"));
const EventsPage = lazy(() => import("./pages/admin/events/EventsPage"));
const RedirectList = lazy(() => import("./pages/admin/redirects/RedirectList"));
const RedirectCreate = lazy(() => import("./pages/admin/redirects/RedirectCreate"));
const RedirectEdit = lazy(() => import("./pages/admin/redirects/RedirectEdit"));

const BreakingNewsList = lazy(() => import("./pages/admin/breaking-news/BreakingNewsList"));
const BreakingNewsCreate = lazy(() => import("./pages/admin/breaking-news/BreakingNewsCreate"));
const EditBreakingNews = lazy(() => import("./pages/admin/breaking-news/EditBreakingNews"));

const PublisherProfileList = lazy(() => import("./pages/admin/publisher-profile/PublisherProfileList"));
const PublisherProfileCreate = lazy(() => import("./pages/admin/publisher-profile/PublisherProfileCreate"));
const EditPublisherProfile = lazy(() => import("./pages/admin/publisher-profile/EditPublisherProfile"));

const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-slate-600" />
  </div>
);

function App() {
  return (
    <Router future={{ v7_relativeSplatPath: true }}>
      <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/portal" element={<Portal />} />
          <Route path="/magazine" element={<Magazine />} />
          <Route path="/reports/:slug" element={<PublicArticlePage type="report" />} />
          <Route path="/news/:slug" element={<PublicArticlePage type="news" />} />
          <Route path="/preview/editor/report" element={<PublicArticlePage type="report" previewMode />} />
          <Route path="/preview/editor/news" element={<PublicArticlePage type="news" previewMode />} />
          <Route path="/category/:slug" element={<PublicArchivePage mode="category" />} />
          <Route path="/subcategory/:slug" element={<PublicArchivePage mode="subcategory" />} />
          <Route path="/tag/:slug" element={<PublicArchivePage mode="tag" />} />
          <Route path="/search" element={<PublicArchivePage mode="search" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/home" element={<Home />} />
          <Route path="/profile" element={<Profile />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin", "author", "user"]}>
                <AdminMainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="guidance" element={<GuidanceCenter />} />

            <Route path="categories">
              <Route index element={<CategoryList />} />
              <Route path="create" element={<CategoryCreate />} />
              <Route path="edit/:id" element={<EditCategory />} />
            </Route>

            <Route path="subcategories">
              <Route index element={<SubList />} />
              <Route path="create" element={<SubCreate />} />
              <Route path="edit/:id" element={<EditSub />} />
            </Route>

            <Route path="tags">
              <Route index element={<TagList />} />
              <Route path="create" element={<TagCreate />} />
              <Route path="edit/:id" element={<EditTags />} />
            </Route>

            <Route path="reports">
              <Route index element={<ReportList />} />
              <Route path="all" element={<ReportsList />} />
              <Route path="create" element={<ReportCreate />} />
              <Route path="editor/create" element={<ReportFormCreatePage />} />
              <Route path="editor/edit/:id" element={<ReportFormEditPage />} />
              <Route path="preview/:id" element={<ReportPreviewPage />} />
              <Route path="edit/:id" element={<ReportEdit />} />
            </Route>

            <Route path="news" element={<NewsList />} />
            <Route path="news/create" element={<NewsCreatePage />} />
            <Route path="news/edit/:id" element={<NewsEditPage />} />
            <Route path="news/preview/:id" element={<NewsPreviewPage />} />

            <Route path="navigation" element={<NavCMS />} />
            <Route path="seo-discovery" element={<SeoDiscoveryCMS />} />
            <Route path="social-automation" element={<SocialAutomationDashboard />} />
            <Route path="ai-news-studio" element={<AiNewsStudioDashboard />} />
            <Route path="ingestion-review" element={<IngestionReviewDashboard />} />
            <Route path="seo-article-editor" element={<ArticleEditor />} />
            <Route path="seo-images" element={<ImageManager />} />
            <Route path="seo-site-settings" element={<SiteSettingsPrompt />} />
            <Route path="sitemap-dashboard" element={<SitemapDashboard />} />
            <Route path="comments" element={<CommentsList />} />
            <Route path="newsletter" element={<SubscriberList />} />
            <Route path="media" element={<MediaLibrary />} />
            <Route path="cms/preview/navigation/:id" element={<NavigationPreviewPage />} />
            <Route path="cms/preview/home/:id" element={<HomePreviewPage />} />

            <Route path="redirects">
              <Route index element={<RedirectList />} />
              <Route path="create" element={<RedirectCreate />} />
              <Route path="edit/:id" element={<RedirectEdit />} />
            </Route>

            <Route path="breaking-news">
              <Route index element={<BreakingNewsList />} />
              <Route path="create" element={<BreakingNewsCreate />} />
              <Route path="edit/:id" element={<EditBreakingNews />} />
            </Route>

            <Route path="publisher-profiles">
              <Route index element={<PublisherProfileList />} />
              <Route path="create" element={<PublisherProfileCreate />} />
              <Route path="edit/:id" element={<EditPublisherProfile />} />
            </Route>

            <Route path="settings" element={<SettingsPage />} />
            <Route path="versions" element={<VersionsPage />} />
            <Route path="events" element={<EventsPage />} />

            <Route path="users">
              <Route index element={<UserList />} />
              <Route path="create" element={<UserCreate />} />
              <Route path="edit/:id" element={<UserEdit />} />
            </Route>

            <Route path="home">
              <Route path="cms" element={<HomeCMS />} />
              <Route path="homes-cms" element={<HomesCMS />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
