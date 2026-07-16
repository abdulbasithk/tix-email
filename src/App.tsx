import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { EmailLayout } from '@/components/layout/EmailLayout';

// Auth Pages
import LoginPage from '@/pages/auth/LoginPage';

// Email Blast Pages
import EmailDashboardPage from '@/pages/email/EmailDashboardPage';
import EmailTemplateListPage from '@/pages/email/EmailTemplateListPage';
import EmailTemplateFormPage from '@/pages/email/EmailTemplateFormPage';
import EmailRecipientListPage from '@/pages/email/EmailRecipientListPage';
import EmailRecipientImportPage from '@/pages/email/EmailRecipientImportPage';
import EmailGroupListPage from '@/pages/email/EmailGroupListPage';
import EmailGroupDetailPage from '@/pages/email/EmailGroupDetailPage';
import EmailCampaignListPage from '@/pages/email/EmailCampaignListPage';
import EmailCampaignFormPage from '@/pages/email/EmailCampaignFormPage';
import EmailCampaignDetailPage from '@/pages/email/EmailCampaignDetailPage';
import EmailSettingsPage from '@/pages/email/EmailSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Email Blast Routes */}
          <Route element={<AuthGuard />}>
            <Route element={<EmailLayout />}>
              <Route path="/" element={<EmailDashboardPage />} />
              
              <Route path="/templates" element={<EmailTemplateListPage />} />
              <Route path="/templates/create" element={<EmailTemplateFormPage />} />
              <Route path="/templates/:id" element={<EmailTemplateFormPage />} />

              <Route path="/recipients" element={<EmailRecipientListPage />} />
              <Route path="/recipients/import" element={<EmailRecipientImportPage />} />

              <Route path="/groups" element={<EmailGroupListPage />} />
              <Route path="/groups/:id" element={<EmailGroupDetailPage />} />

              <Route path="/campaigns" element={<EmailCampaignListPage />} />
              <Route path="/campaigns/create" element={<EmailCampaignFormPage />} />
              <Route path="/campaigns/:id" element={<EmailCampaignDetailPage />} />

              <Route path="/settings" element={<EmailSettingsPage />} />
            </Route>
          </Route>

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster theme="dark" position="bottom-right" closeButton richColors />
    </QueryClientProvider>
  );
}
