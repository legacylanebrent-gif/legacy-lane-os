import { useEffect } from 'react'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import LegacyRouteRedirect from './lib/LegacyRouteRedirect';
import SalePricingTool from './pages/SalePricingTool';
import ApiKeyManager from './pages/ApiKeyManager';
import ManageTeam from './pages/ManageTeam';
import AdminLeadsSocialAds from './pages/AdminLeadsSocialAds';
import AdminLeadsPropstream from './pages/AdminLeadsPropstream';
import AdminLeadsWebsite from './pages/AdminLeadsWebsite';
import AIAssistant from './pages/AIAssistant';
import SocialAdsHub from './pages/SocialAdsHub';
import AdminAICredits from './pages/AdminAICredits';
import MarketplaceItemDetail from './pages/MarketplaceItemDetail';
import ScanAndCart from './pages/ScanAndCart';
import MySaleDay from './pages/MySaleDay';
import PosPractice from './pages/PosPractice';
import LiveSale from './pages/LiveSale';
import CheckoutStation from './pages/CheckoutStation';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import GuideAIBotGlobal from '@/components/guide/GuideAIBotGlobal';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import SalePipeline from './pages/SalePipeline';
import ReferralOutreach from './pages/ReferralOutreach';
import LeadFunnel from './pages/LeadFunnel';
import LeadSourcePerformance from './pages/LeadSourcePerformance';
import ProfessionalNetwork from './pages/ProfessionalNetwork';
import ConsultationMode from './pages/ConsultationMode';
import ProjectDashboard from './pages/ProjectDashboard';
import PartnerReferral from './pages/PartnerReferral';
import ReferralEligibility from './pages/ReferralEligibility';
import AdminReferralEligibility from './pages/AdminReferralEligibility';
import TerritoryHeatmap from './pages/TerritoryHeatmap';
import ContentCalendar from './pages/ContentCalendar';
import SEOBoostDashboard from './pages/SEOBoostDashboard';
import CSVLeadImport from './pages/CSVLeadImport';
import AdminLeadImporter from './pages/AdminLeadImporter';
import CompanyLanding from './pages/CompanyLanding';
import CompareEstateSales from './pages/CompareEstateSales';
import ReferralDashboard from './pages/ReferralDashboard';
import ReferralBatchInvite from './pages/ReferralBatchInvite';
import OperatorProfile from './pages/OperatorProfile';
import OperatorDashboard from './pages/OperatorDashboard';
import SoldInventory from './pages/SoldInventory';
import StorageManagement from './pages/StorageManagement';
import ViewStorageContents from './pages/ViewStorageContents';
import ResellerDashboard from './pages/ResellerDashboard';
import LandingPageSaleLeak from './pages/LandingPageSaleLeak';
import LandingPageProfitLevers from './pages/LandingPageProfitLevers';
import LandingPageScaleReady from './pages/LandingPageScaleReady';
import LandingPageCalculator from './pages/LandingPageCalculator';
import LandingPageChaosToControl from './pages/LandingPageChaosToControl';
import LandingPageOfferClose from './pages/LandingPageOfferClose';
import LandingPageFitFinder from './pages/LandingPageFitFinder';
import LandingPageReferralEngine from './pages/LandingPageReferralEngine';
import LandingPageAIPlan from './pages/LandingPageAIPlan';
import LandingPageRetarget from './pages/LandingPageRetarget';
import LandingPageConsumer from './pages/LandingPageConsumer';
import LandingPageAgent from './pages/LandingPageAgent';
import SaleGuide from './pages/SaleGuide';
import DIYSaleSignup from './pages/DIYSaleSignup';
import AgentPartnerships from './pages/AgentPartnerships';
import JoinReferralExchange from './pages/JoinReferralExchange';
import ReferralDealPipeline from './pages/ReferralDealPipeline';
import OperatorCommissions from './pages/OperatorCommissions';
import OperatorWalletDashboard from './pages/OperatorWalletDashboard.jsx';
import OperatorPayoutWallet from './pages/OperatorPayoutWallet.jsx';
import AdminAIOperator from './pages/AdminAIOperator.jsx';
import MarketingPreferences from './pages/MarketingPreferences';
import CustomerIODashboard from './pages/CustomerIODashboard';
import OperatorMarketingDashboard from './pages/OperatorMarketingDashboard';
import OperatorMarketingHub from './pages/OperatorMarketingHub';
import OperatorLinks from './pages/OperatorLinks';
import OperatorLaunchMode from './pages/OperatorLaunchMode';
import MyLinks from './pages/MyLinks';
import CustomerIOReportingCenter from './pages/CustomerIOReportingCenter';
import CustomerIOEmailTest from './pages/CustomerIOEmailTest';
import CheckIn from './pages/CheckIn';
import EarlySignIn from './pages/EarlySignIn';
import MyEarlySignIns from './pages/MyEarlySignIns';
import RoutePlanner from './pages/RoutePlanner';
import FavoriteCompanies from './pages/FavoriteCompanies';
import VendorProfile from './pages/VendorProfile';
import SaleConversionPipelinePage from './pages/SaleConversionPipeline';
import SettlementStatement from './pages/SettlementStatement';
import CompanyEmailEnrichment from './pages/CompanyEmailEnrichment';
import BrowseOperators from './pages/BrowseOperators';
import HowToUse from './pages/HowToUse';
import AgentOperatorPortal from './pages/AgentOperatorPortal';
import AdminAgentApplications from './pages/AdminAgentApplications';
import AdminTerritoryDashboard from './pages/AdminTerritoryDashboard';
import AgentDashboard from './pages/AgentDashboard';
import AdminEstatesalesOrg from './pages/AdminEstatesalesOrg';
import FutOperLeads from './pages/FutOperLeads';
import AutonomousRunsDashboard from './pages/AutonomousRunsDashboard';
import AdminDashboard from './pages/AdminDashboard';
import StateOperators from './pages/StateOperators';
import NationalCoverageGrid from './pages/NationalCoverageGrid';
import TerritoryFBManager from './pages/TerritoryFBManager';
import ImportedSalesDashboard from './pages/ImportedSalesDashboard';
import LandingPageOneDay from './pages/LandingPageOneDay';
import PlatformExpenses from './pages/PlatformExpenses';
import PlatformAds from './pages/PlatformAds';
import PlatformSEODashboard from './pages/PlatformSEODashboard.jsx';
import ActualRevenue from './pages/ActualRevenue';
import EstimatedPNL from './pages/EstimatedPNL';
import ScalabilityManager from './pages/ScalabilityManager';
import MySalesGuide from './pages/MySalesGuide';
import CleanoutEditor from './pages/CleanoutEditor';
import CleanoutDetail from './pages/CleanoutDetail';
import DonationEditor from './pages/DonationEditor';
import DonationDetail from './pages/DonationDetail';
import VendorManagement from './pages/VendorManagement.jsx';
import VendorClaim from './pages/VendorClaim.jsx';
import CityHubPage from './pages/CityHubPage';
import CategoryHubPage from './pages/CategoryHubPage';
import BrandHubPage from './pages/BrandHubPage';
import BlogPost from './pages/BlogPost';
import AdminBlogSelector from './pages/AdminBlogSelector';
import BlogIndex from './pages/BlogIndex';
import CompanyProfilePage from './pages/CompanyProfilePage';
import SaleRecapPage from './pages/SaleRecapPage';
import ManualFallbackKit from './pages/ManualFallbackKit';
import CompanyKnowledge from './pages/CompanyKnowledge';
import KnowledgeManager from './pages/KnowledgeManager';
import PriceGuidePage from './pages/PriceGuidePage';
import WantedItemsPage from './pages/WantedItemsPage';
import WeeklyVideoIntelligence from './pages/WeeklyVideoIntelligence';
import WhyIEstateSalen from './pages/WhyIEstateSalen';
import ProbateHub from './pages/ProbateHub';
import ProbateStatePage from './pages/ProbateStatePage';
import ProbateChecklist from './pages/ProbateChecklist';
import AdminProbateEngine from './pages/AdminProbateEngine';
import AdminLifeTransitionEngine from './pages/AdminLifeTransitionEngine';
import AdminContentEngine from './pages/AdminContentEngine';
import EstateChecklist from './pages/EstateChecklist';
import AdminPhase12Deploy from './pages/AdminPhase12Deploy';
import AdminBuildReport from './pages/AdminBuildReport';
import PropstreamREListings from './pages/PropstreamREListings';
import PropstreamREListingImporter from './pages/PropstreamREListingImporter';
import AgentListingEstateSaleRequest from './pages/AgentListingEstateSaleRequest';
import ClaimBusiness from './pages/ClaimBusiness';
import OnboardingChat from './pages/OnboardingChat';
import ResellerNetwork from './pages/ResellerNetwork';
import MyResellerLeads from './pages/MyResellerLeads';
import CleanoutNetwork from './pages/CleanoutNetwork';
import AdminCleanoutLeads from './pages/AdminCleanoutLeads';
import AgentRequestThankYou from './pages/AgentRequestThankYou';
import LaunchAuditCenter from './pages/LaunchAuditCenter';
import AdminHousioSync from './pages/AdminHousioSync';
import ResellerPackupEventEditor from './pages/ResellerPackupEventEditor';
import ResellerPackupEvents from './pages/ResellerPackupEvents';
import AdminCentralRepository from './pages/AdminCentralRepository';
import AdminItemObservations from './pages/AdminItemObservations';
import LandingPageBizInABox from './pages/LandingPageBizInABox';
import LaunchCommandCenter from './pages/LaunchCommandCenter';
import NotificationAnalytics from './pages/NotificationAnalytics';
import RelationshipHealthDashboard from './pages/RelationshipHealthDashboard';
import RelationshipsDashboard from './pages/RelationshipsDashboard';
import SuperAgentCommandCenter from './pages/SuperAgentCommandCenter.jsx';
import PropstreamAgentLeads from './pages/PropstreamAgentLeads';
import MobileHome from './pages/MobileHome';
import MobileAppShell from '@/components/layout/MobileAppShell';
import CollectorDealerDashboard from './pages/CollectorDealerDashboard';
import RewardDetail from './pages/RewardDetail';
import ReferCompany from './pages/ReferCompany';
import MyCalendar from './pages/MyCalendar';
import ErrorBoundary from './components/ErrorBoundary';
import ScrollToTop from './lib/ScrollToTop';
import TrainingBlog from './pages/TrainingBlog';
import TrainingArticleDetail from './pages/TrainingArticleDetail';
import CoolFindsBlog from './pages/CoolFindsBlog';
import CoolFindsSubmit from './pages/CoolFindsSubmit';
import CoolFindsDetail from './pages/CoolFindsDetail';
import AdminCoolFinds from './pages/AdminCoolFinds';
import EstateSaleCompanyDirectory from './pages/EstateSaleCompanyDirectory';
import AdminMasterOperatorDirectory from './pages/AdminMasterOperatorDirectory';
import RealEstateAgentDirectory from './pages/RealEstateAgentDirectory';
import AdminRealEstateAgentDirectory from './pages/AdminRealEstateAgentDirectory';
import AdminPropstreamAgentEmailDrafts from './pages/AdminPropstreamAgentEmailDrafts';
import CommunityEvents from './pages/CommunityEvents';
import CommunityEventSubmit from './pages/CommunityEventSubmit';
import AdminCommunityEvents from './pages/AdminCommunityEvents';
import ThankYou from './pages/ThankYou';
import TerritoryMigrationAudit from './pages/TerritoryMigrationAudit';
import AdminIdentityMonitor from './pages/AdminIdentityMonitor';
import AdminLinks from './pages/AdminLinks';
import AdminApiKeys from './pages/AdminApiKeys';
import PunchList from './pages/PunchList';
import AllExpenses from './pages/AllExpenses';
import CoachingGlossary from './pages/CoachingGlossary';
import SalePublication from './pages/SalePublication';
import SaleClientDecisions from './pages/SaleClientDecisions';
import SaleCloseout from './pages/SaleCloseout';
import TransitionCompletion from './pages/TransitionCompletion';
import WebsiteRuntimeProbe from './pages/WebsiteRuntimeProbe';
import OperatorSitePage from './pages/OperatorSitePage';
import AdminBusinessBuilder from './pages/AdminBusinessBuilder';
import WebsiteManager from './pages/WebsiteManager';
import ClientWebsiteManager from './pages/ClientWebsiteManager';
import WebsiteInviteAccept from './pages/WebsiteInviteAccept';
import PilotLaunchCenter from './pages/PilotLaunchCenter';
import OperatorCalendar from './pages/OperatorCalendar';
import OperatorWorkload from './pages/OperatorWorkload';
import OperatorSkills from './pages/OperatorSkills';
import BusinessDocuments from './pages/BusinessDocuments';
import TeamMembers from './pages/TeamMembers';
import MyPolicies from './pages/MyPolicies';
import ComplianceQuestions from './pages/ComplianceQuestions';
import OperatorServices from './pages/OperatorServices';
import ClientTestimonials from './pages/ClientTestimonials';
import MyWebsite from './pages/MyWebsite';
import MarketingKit from './pages/MarketingKit';
import BuyerAudience from './pages/BuyerAudience';
import CaseStudies from './pages/CaseStudies';
import SellerOnboarding from './pages/SellerOnboarding';
import EquipmentManager from './pages/EquipmentManager';
import SaleEquipment from './pages/SaleEquipment';
import ItemLabels from './pages/ItemLabels';
import PrepareSale from './pages/PrepareSale';
import ProposalAgreement from './pages/ProposalAgreement';
import AgentPendingListings from './pages/AgentPendingListings';
import AdminAgentListingImports from './pages/AdminAgentListingImports';
import SubmitClientReferral from './pages/SubmitClientReferral';
import AgentReferralResponse from './pages/AgentReferralResponse';
import CommunicationsConnect from './pages/CommunicationsConnect';
import MyWishlist from './pages/MyWishlist';

// Life Transition SEO Engine — Phase 2
import ProbateHubV2 from './pages/life-transition/ProbateHubV2';
import PreProbateHub from './pages/life-transition/PreProbateHub';
import InheritedPropertyHub from './pages/life-transition/InheritedPropertyHub';
import SeniorDownsizingHub from './pages/life-transition/SeniorDownsizingHub';
import AssistedLivingHub from './pages/life-transition/AssistecdLivingHub';
import DivorcePropertyHub from './pages/life-transition/DivorcePropertyHub';
import ForeclosureCleanoutHub from './pages/life-transition/ForeclosureCleanoutHub';
import EstateCleanoutHub from './pages/life-transition/EstateCleanoutHub';
import ExecutorGuideHub from './pages/life-transition/ExecutorGuideHub';
import TrusteeGuideHub from './pages/life-transition/TrusteeGuideHub';
import HeirGuideHub from './pages/life-transition/HeirGuideHub';
import MovingSaleHub from './pages/life-transition/MovingSaleHub';
import ItemsHub from './pages/life-transition/ItemsHub';
import ItemDetailPage from './pages/life-transition/ItemDetailPage';
import LearnHub from './pages/life-transition/LearnHub';
import EstateSettlementPlanner from './pages/life-transition/EstateSettlementPlanner';
import LifeEventStatePage from './pages/life-transition/LifeEventStatePage';
import LifeEventCountyPage from './pages/life-transition/LifeEventCountyPage';
import ProviderDirectoryPage from './pages/life-transition/ProviderDirectoryPage';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <MainPage />
        </LayoutWrapper>
      } />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="/SalePricingTool" element={<LayoutWrapper currentPageName="SalePricingTool"><SalePricingTool /></LayoutWrapper>} />
      <Route path="/ApiKeyManager" element={<LayoutWrapper currentPageName="ApiKeyManager"><ApiKeyManager /></LayoutWrapper>} />
      <Route path="/ManageTeam" element={<LayoutWrapper currentPageName="ManageTeam"><ManageTeam /></LayoutWrapper>} />
      <Route path="/AdminLeadsSocialAds" element={<LayoutWrapper currentPageName="AdminLeadsSocialAds"><AdminLeadsSocialAds /></LayoutWrapper>} />
      <Route path="/AdminLeadsPropstream" element={<LayoutWrapper currentPageName="AdminLeadsPropstream"><AdminLeadsPropstream /></LayoutWrapper>} />
      <Route path="/AdminLeadsWebsite" element={<LayoutWrapper currentPageName="AdminLeadsWebsite"><AdminLeadsWebsite /></LayoutWrapper>} />
      <Route path="/AIAssistant" element={<LayoutWrapper currentPageName="AIAssistant"><AIAssistant /></LayoutWrapper>} />
      <Route path="/SocialAdsHub" element={<LayoutWrapper currentPageName="SocialAdsHub"><SocialAdsHub /></LayoutWrapper>} />
      <Route path="/AdminAICredits" element={<LayoutWrapper currentPageName="AdminAICredits"><AdminAICredits /></LayoutWrapper>} />
      <Route path="/MarketplaceItemDetail" element={<LayoutWrapper currentPageName="MarketplaceItemDetail"><MarketplaceItemDetail /></LayoutWrapper>} />
      <Route path="/MyWishlist" element={<LayoutWrapper currentPageName="MyWishlist"><MyWishlist /></LayoutWrapper>} />
      <Route path="/ScanAndCart" element={<LayoutWrapper currentPageName="ScanAndCart"><ScanAndCart /></LayoutWrapper>} />
      <Route path="/MySaleDay" element={<LayoutWrapper currentPageName="MySaleDay"><MySaleDay /></LayoutWrapper>} />
      <Route path="/PosPractice" element={<LayoutWrapper currentPageName="PosPractice"><PosPractice /></LayoutWrapper>} />
      <Route path="/LiveSale" element={<LayoutWrapper currentPageName="LiveSale"><LiveSale /></LayoutWrapper>} />
      <Route path="/SaleGuide" element={<LayoutWrapper currentPageName="SaleGuide"><SaleGuide /></LayoutWrapper>} />
      <Route path="/CheckoutStation" element={<LayoutWrapper currentPageName="CheckoutStation"><CheckoutStation /></LayoutWrapper>} />
      <Route path="/SalePipeline" element={<LayoutWrapper currentPageName="SalePipeline"><SalePipeline /></LayoutWrapper>} />
      <Route path="/ReferralOutreach" element={<LayoutWrapper currentPageName="ReferralOutreach"><ReferralOutreach /></LayoutWrapper>} />
      <Route path="/LeadFunnel" element={<LayoutWrapper currentPageName="LeadFunnel"><LeadFunnel /></LayoutWrapper>} />
      <Route path="/LeadSourcePerformance" element={<LayoutWrapper currentPageName="LeadSourcePerformance"><LeadSourcePerformance /></LayoutWrapper>} />
      <Route path="/ProfessionalNetwork" element={<LayoutWrapper currentPageName="ProfessionalNetwork"><ProfessionalNetwork /></LayoutWrapper>} />
      <Route path="/Consultation" element={<LayoutWrapper currentPageName="Consultation"><ConsultationMode /></LayoutWrapper>} />
          <Route path="/ProjectDashboard" element={<LayoutWrapper currentPageName="ProjectDashboard"><ProjectDashboard /></LayoutWrapper>} />
      <Route path="/TerritoryHeatmap" element={<LayoutWrapper currentPageName="TerritoryHeatmap"><TerritoryHeatmap /></LayoutWrapper>} />
      <Route path="/ContentCalendar" element={<LayoutWrapper currentPageName="ContentCalendar"><ContentCalendar /></LayoutWrapper>} />
      <Route path="/SEOBoostDashboard" element={<LayoutWrapper currentPageName="SEOBoostDashboard"><SEOBoostDashboard /></LayoutWrapper>} />
      <Route path="/CSVLeadImport" element={<LayoutWrapper currentPageName="CSVLeadImport"><CSVLeadImport /></LayoutWrapper>} />
      <Route path="/AdminLeadImporter" element={<LayoutWrapper currentPageName="AdminLeadImporter"><AdminLeadImporter /></LayoutWrapper>} />
      <Route path="/CompanyLanding" element={<CompanyLanding />} />
      <Route path="/PartnerReferral" element={<PartnerReferral />} />
      <Route path="/ReferralEligibility" element={<LayoutWrapper currentPageName="ReferralEligibility"><ReferralEligibility /></LayoutWrapper>} />
      <Route path="/AdminReferralEligibility" element={<LayoutWrapper currentPageName="AdminReferralEligibility"><AdminReferralEligibility /></LayoutWrapper>} />
      <Route path="/CompareEstateSales" element={<LayoutWrapper currentPageName="CompareEstateSales"><CompareEstateSales /></LayoutWrapper>} />
      <Route path="/ReferralDashboard" element={<LayoutWrapper currentPageName="ReferralDashboard"><ReferralDashboard /></LayoutWrapper>} />
      <Route path="/ReferralBatchInvite" element={<LayoutWrapper currentPageName="ReferralBatchInvite"><ReferralBatchInvite /></LayoutWrapper>} />
      <Route path="/OperatorProfile" element={<LayoutWrapper currentPageName="OperatorProfile"><OperatorProfile /></LayoutWrapper>} />
      <Route path="/OperatorDashboard" element={<LayoutWrapper currentPageName="OperatorDashboard"><OperatorDashboard /></LayoutWrapper>} />
      <Route path="/OperatorLaunchMode" element={<LayoutWrapper currentPageName="OperatorLaunchMode"><OperatorLaunchMode /></LayoutWrapper>} />
      <Route path="/SoldInventory" element={<LayoutWrapper currentPageName="SoldInventory"><SoldInventory /></LayoutWrapper>} />
      <Route path="/StorageManagement" element={<LayoutWrapper currentPageName="StorageManagement"><StorageManagement /></LayoutWrapper>} />
      <Route path="/ViewStorageContents" element={<LayoutWrapper currentPageName="ViewStorageContents"><ViewStorageContents /></LayoutWrapper>} />
      <Route path="/ResellerDashboard" element={<LayoutWrapper currentPageName="ResellerDashboard"><ResellerDashboard /></LayoutWrapper>} />
      <Route path="/CollectorDealerDashboard" element={<LayoutWrapper currentPageName="CollectorDealerDashboard"><CollectorDealerDashboard /></LayoutWrapper>} />
      <Route path="/IsoCenter" element={<Navigate to="/MyProfile?tab=buyer_prefs" replace />} />
      <Route path="/RewardDetail" element={<RewardDetail />} />
      <Route path="/ReferCompany" element={<LayoutWrapper currentPageName="ReferCompany"><ReferCompany /></LayoutWrapper>} />
      <Route path="/MyCalendar" element={<LayoutWrapper currentPageName="MyCalendar"><MyCalendar /></LayoutWrapper>} />
      <Route path="/TrainingBlog" element={<LayoutWrapper currentPageName="TrainingBlog"><TrainingBlog /></LayoutWrapper>} />
      <Route path="/training/:slug" element={<LayoutWrapper currentPageName="TrainingArticleDetail"><TrainingArticleDetail /></LayoutWrapper>} />
      <Route path="/LandingPageSaleLeak" element={<LandingPageSaleLeak />} />
      <Route path="/LandingPageProfitLevers" element={<LandingPageProfitLevers />} />
      <Route path="/LandingPageScaleReady" element={<LandingPageScaleReady />} />
      <Route path="/LandingPageCalculator" element={<LandingPageCalculator />} />
      <Route path="/LandingPageChaosToControl" element={<LandingPageChaosToControl />} />
      <Route path="/LandingPageOfferClose" element={<LandingPageOfferClose />} />
      <Route path="/LandingPageFitFinder" element={<LandingPageFitFinder />} />
      <Route path="/LandingPageReferralEngine" element={<LandingPageReferralEngine />} />
      <Route path="/LandingPageAIPlan" element={<LandingPageAIPlan />} />
      <Route path="/LandingPageRetarget" element={<LandingPageRetarget />} />
      <Route path="/LandingPageBizInABox" element={<LandingPageBizInABox />} />
      <Route path="/LandingPageConsumer" element={<LandingPageConsumer />} />
      <Route path="/LandingPageAgent" element={<LandingPageAgent />} />
      <Route path="/DIYSaleSignup" element={<DIYSaleSignup />} />
      <Route path="/AgentPartnerships" element={<LayoutWrapper currentPageName="AgentPartnerships"><AgentPartnerships /></LayoutWrapper>} />
      <Route path="/JoinReferralExchange" element={<LayoutWrapper currentPageName="JoinReferralExchange"><JoinReferralExchange /></LayoutWrapper>} />
      <Route path="/ReferralDealPipeline" element={<LayoutWrapper currentPageName="ReferralDealPipeline"><ReferralDealPipeline /></LayoutWrapper>} />
      <Route path="/OperatorCommissions" element={<LayoutWrapper currentPageName="OperatorCommissions"><OperatorCommissions /></LayoutWrapper>} />
      <Route path="/OperatorWalletDashboard" element={<LayoutWrapper currentPageName="OperatorWalletDashboard"><OperatorWalletDashboard /></LayoutWrapper>} />
      <Route path="/OperatorPayoutWallet" element={<LayoutWrapper currentPageName="OperatorPayoutWallet"><OperatorPayoutWallet /></LayoutWrapper>} />
      <Route path="/AdminAIOperator" element={<LayoutWrapper currentPageName="AdminAIOperator"><AdminAIOperator /></LayoutWrapper>} />
      <Route path="/MarketingPreferences" element={<LayoutWrapper currentPageName="MarketingPreferences"><MarketingPreferences /></LayoutWrapper>} />
      <Route path="/CustomerIODashboard" element={<LayoutWrapper currentPageName="CustomerIODashboard"><CustomerIODashboard /></LayoutWrapper>} />
      <Route path="/OperatorMarketingDashboard" element={<LayoutWrapper currentPageName="OperatorMarketingDashboard"><OperatorMarketingDashboard /></LayoutWrapper>} />
      <Route path="/OperatorMarketingHub" element={<LayoutWrapper currentPageName="OperatorMarketingHub"><OperatorMarketingHub /></LayoutWrapper>} />
      <Route path="/OperatorLinks" element={<LayoutWrapper currentPageName="OperatorLinks"><OperatorLinks /></LayoutWrapper>} />
      <Route path="/MyLinks" element={<LayoutWrapper currentPageName="MyLinks"><MyLinks /></LayoutWrapper>} />
      <Route path="/CustomerIOReportingCenter" element={<LayoutWrapper currentPageName="CustomerIOReportingCenter"><CustomerIOReportingCenter /></LayoutWrapper>} />
      <Route path="/CustomerIOEmailTest" element={<LayoutWrapper currentPageName="CustomerIOEmailTest"><CustomerIOEmailTest /></LayoutWrapper>} />
      <Route path="/CheckIn" element={<CheckIn />} />
      <Route path="/EarlySignIn" element={<LayoutWrapper currentPageName="EarlySignIn"><EarlySignIn /></LayoutWrapper>} />
      <Route path="/MyEarlySignIns" element={<LayoutWrapper currentPageName="MyEarlySignIns"><MyEarlySignIns /></LayoutWrapper>} />
      <Route path="/RoutePlanner" element={<RoutePlanner />} />
      <Route path="/FavoriteCompanies" element={<LayoutWrapper currentPageName="FavoriteCompanies"><FavoriteCompanies /></LayoutWrapper>} />
      <Route path="/VendorProfile" element={<LayoutWrapper currentPageName="VendorProfile"><VendorProfile /></LayoutWrapper>} />
      <Route path="/SaleConversionPipeline" element={<LayoutWrapper currentPageName="SaleConversionPipeline"><SaleConversionPipelinePage /></LayoutWrapper>} />
      <Route path="/SettlementStatement" element={<LayoutWrapper currentPageName="SettlementStatement"><SettlementStatement /></LayoutWrapper>} />
      <Route path="/CompanyEmailEnrichment" element={<LayoutWrapper currentPageName="CompanyEmailEnrichment"><CompanyEmailEnrichment /></LayoutWrapper>} />
      <Route path="/BrowseOperators" element={<BrowseOperators />} />
      <Route path="/HowToUse" element={<LayoutWrapper currentPageName="HowToUse"><HowToUse /></LayoutWrapper>} />
      <Route path="/AgentOperatorPortal" element={<LayoutWrapper currentPageName="AgentOperatorPortal"><AgentOperatorPortal /></LayoutWrapper>} />
      <Route path="/AdminAgentApplications" element={<LayoutWrapper currentPageName="AdminAgentApplications"><AdminAgentApplications /></LayoutWrapper>} />
      <Route path="/AdminTerritoryDashboard" element={<LayoutWrapper currentPageName="AdminTerritoryDashboard"><AdminTerritoryDashboard /></LayoutWrapper>} />
      <Route path="/AgentDashboard" element={<LayoutWrapper currentPageName="AgentDashboard"><AgentDashboard /></LayoutWrapper>} />
      <Route path="/AdminEstatesalesOrg" element={<LayoutWrapper currentPageName="AdminEstatesalesOrg"><AdminEstatesalesOrg /></LayoutWrapper>} />
      <Route path="/FutOperLeads" element={<LayoutWrapper currentPageName="FutOperLeads"><FutOperLeads /></LayoutWrapper>} />
      <Route path="/AutonomousRunsDashboard" element={<LayoutWrapper currentPageName="AutonomousRunsDashboard"><AutonomousRunsDashboard /></LayoutWrapper>} />
      <Route path="/AdminDashboard" element={<LayoutWrapper currentPageName="AdminDashboard"><AdminDashboard /></LayoutWrapper>} />
      <Route path="/AdminLinks" element={<LayoutWrapper currentPageName="AdminLinks"><AdminLinks /></LayoutWrapper>} />
      <Route path="/AdminApiKeys" element={<LayoutWrapper currentPageName="AdminApiKeys"><AdminApiKeys /></LayoutWrapper>} />
      <Route path="/PunchList" element={<LayoutWrapper currentPageName="PunchList"><PunchList /></LayoutWrapper>} />
      <Route path="/AllExpenses" element={<LayoutWrapper currentPageName="AllExpenses"><AllExpenses /></LayoutWrapper>} />
      <Route path="/CoachingGlossary" element={<LayoutWrapper currentPageName="CoachingGlossary"><CoachingGlossary /></LayoutWrapper>} />
      <Route path="/SalePublication" element={<LayoutWrapper currentPageName="SalePublication"><SalePublication /></LayoutWrapper>} />
      <Route path="/SaleClientDecisions" element={<LayoutWrapper currentPageName="SaleClientDecisions"><SaleClientDecisions /></LayoutWrapper>} />
      <Route path="/SaleCloseout" element={<LayoutWrapper currentPageName="SaleCloseout"><SaleCloseout /></LayoutWrapper>} />
      <Route path="/TransitionCompletion" element={<LayoutWrapper currentPageName="TransitionCompletion"><TransitionCompletion /></LayoutWrapper>} />
      <Route path="/website-runtime" element={<WebsiteRuntimeProbe />} />
      <Route path="/AdminBusinessBuilder" element={<LayoutWrapper currentPageName="AdminBusinessBuilder"><AdminBusinessBuilder /></LayoutWrapper>} />
      <Route path="/WebsiteManager" element={<LayoutWrapper currentPageName="WebsiteManager"><WebsiteManager /></LayoutWrapper>} />
      <Route path="/ClientWebsiteManager" element={<LayoutWrapper currentPageName="ClientWebsiteManager"><ClientWebsiteManager /></LayoutWrapper>} />
      <Route path="/website-invite" element={<WebsiteInviteAccept />} />
      <Route path="/PilotLaunchCenter" element={<LayoutWrapper currentPageName="PilotLaunchCenter"><PilotLaunchCenter /></LayoutWrapper>} />
      <Route path="/OperatorCalendar" element={<LayoutWrapper currentPageName="OperatorCalendar"><OperatorCalendar /></LayoutWrapper>} />
      <Route path="/OperatorWorkload" element={<LayoutWrapper currentPageName="OperatorWorkload"><OperatorWorkload /></LayoutWrapper>} />
      <Route path="/OperatorSkills" element={<LayoutWrapper currentPageName="OperatorSkills"><OperatorSkills /></LayoutWrapper>} />
      <Route path="/BusinessDocuments" element={<LayoutWrapper currentPageName="BusinessDocuments"><BusinessDocuments /></LayoutWrapper>} />
      <Route path="/TeamMembers" element={<LayoutWrapper currentPageName="TeamMembers"><TeamMembers /></LayoutWrapper>} />
      <Route path="/MyPolicies" element={<LayoutWrapper currentPageName="MyPolicies"><MyPolicies /></LayoutWrapper>} />
      <Route path="/ComplianceQuestions" element={<LayoutWrapper currentPageName="ComplianceQuestions"><ComplianceQuestions /></LayoutWrapper>} />
      <Route path="/OperatorServices" element={<LayoutWrapper currentPageName="OperatorServices"><OperatorServices /></LayoutWrapper>} />
      <Route path="/ClientTestimonials" element={<LayoutWrapper currentPageName="ClientTestimonials"><ClientTestimonials /></LayoutWrapper>} />
      <Route path="/MyWebsite" element={<LayoutWrapper currentPageName="MyWebsite"><MyWebsite /></LayoutWrapper>} />
      <Route path="/MarketingKit" element={<LayoutWrapper currentPageName="MarketingKit"><MarketingKit /></LayoutWrapper>} />
      <Route path="/BuyerAudience" element={<LayoutWrapper currentPageName="BuyerAudience"><BuyerAudience /></LayoutWrapper>} />
      <Route path="/CaseStudies" element={<LayoutWrapper currentPageName="CaseStudies"><CaseStudies /></LayoutWrapper>} />
      <Route path="/SellerOnboarding" element={<LayoutWrapper currentPageName="SellerOnboarding"><SellerOnboarding /></LayoutWrapper>} />
      <Route path="/EquipmentManager" element={<LayoutWrapper currentPageName="EquipmentManager"><EquipmentManager /></LayoutWrapper>} />
      <Route path="/SaleEquipment" element={<LayoutWrapper currentPageName="SaleEquipment"><SaleEquipment /></LayoutWrapper>} />
      <Route path="/ItemLabels" element={<LayoutWrapper currentPageName="ItemLabels"><ItemLabels /></LayoutWrapper>} />
      <Route path="/PrepareSale" element={<LayoutWrapper currentPageName="PrepareSale"><PrepareSale /></LayoutWrapper>} />
      <Route path="/ProposalAgreement" element={<LayoutWrapper currentPageName="ProposalAgreement"><ProposalAgreement /></LayoutWrapper>} />
      <Route path="/AgentPendingListings" element={<LayoutWrapper currentPageName="AgentPendingListings"><AgentPendingListings /></LayoutWrapper>} />
      <Route path="/AdminAgentListingImports" element={<LayoutWrapper currentPageName="AdminAgentListingImports"><AdminAgentListingImports /></LayoutWrapper>} />
      <Route path="/SubmitClientReferral" element={<LayoutWrapper currentPageName="SubmitClientReferral"><SubmitClientReferral /></LayoutWrapper>} />
      <Route path="/AgentReferralResponse" element={<AgentReferralResponse />} />
      <Route path="/CommunicationsConnect" element={<LayoutWrapper currentPageName="CommunicationsConnect"><CommunicationsConnect /></LayoutWrapper>} />

      {/* ── Operator Website Template #1 (Phase 3D.1) ── */}
      <Route path="/site" element={<OperatorSitePage pageType="home" />} />
      <Route path="/site/sales" element={<OperatorSitePage pageType="sales" />} />
      <Route path="/site/sale/:saleSlug" element={<OperatorSitePage pageType="sale_detail" />} />
      <Route path="/site/services/:serviceSlug" element={<OperatorSitePage pageType="service_detail" />} />
      <Route path="/site/gallery" element={<OperatorSitePage pageType="gallery" />} />
      <Route path="/site/about" element={<OperatorSitePage pageType="about" />} />
      <Route path="/site/services" element={<OperatorSitePage pageType="services" />} />
      <Route path="/site/contact" element={<OperatorSitePage pageType="contact" />} />
      <Route path="/site/faq" element={<OperatorSitePage pageType="faq" />} />
      <Route path="/site/legal" element={<OperatorSitePage pageType="legal" />} />
      <Route path="/StateOperators" element={<StateOperators />} />
      <Route path="/NationalCoverageGrid" element={<LayoutWrapper currentPageName="NationalCoverageGrid"><NationalCoverageGrid /></LayoutWrapper>} />
      <Route path="/TerritoryFBManager" element={<LayoutWrapper currentPageName="TerritoryFBManager"><TerritoryFBManager /></LayoutWrapper>} />
      <Route path="/ImportedSalesDashboard" element={<LayoutWrapper currentPageName="ImportedSalesDashboard"><ImportedSalesDashboard /></LayoutWrapper>} />
      <Route path="/LandingPageOneDay" element={<LandingPageOneDay />} />
      <Route path="/PlatformExpenses" element={<LayoutWrapper currentPageName="PlatformExpenses"><PlatformExpenses /></LayoutWrapper>} />
      <Route path="/PlatformAds" element={<LayoutWrapper currentPageName="PlatformAds"><PlatformAds /></LayoutWrapper>} />
      <Route path="/PlatformSEODashboard" element={<LayoutWrapper currentPageName="PlatformSEODashboard"><PlatformSEODashboard /></LayoutWrapper>} />
      <Route path="/ActualRevenue" element={<LayoutWrapper currentPageName="ActualRevenue"><ActualRevenue /></LayoutWrapper>} />
      <Route path="/EstimatedPNL" element={<LayoutWrapper currentPageName="EstimatedPNL"><EstimatedPNL /></LayoutWrapper>} />
      <Route path="/ScalabilityManager" element={<LayoutWrapper currentPageName="ScalabilityManager"><ScalabilityManager /></LayoutWrapper>} />
      <Route path="/MySalesGuide" element={<LayoutWrapper currentPageName="MySalesGuide"><MySalesGuide /></LayoutWrapper>} />
      <Route path="/CleanoutEditor" element={<LayoutWrapper currentPageName="CleanoutEditor"><CleanoutEditor /></LayoutWrapper>} />
      <Route path="/CleanoutDetail" element={<LayoutWrapper currentPageName="CleanoutDetail"><CleanoutDetail /></LayoutWrapper>} />
      <Route path="/DonationEditor" element={<LayoutWrapper currentPageName="DonationEditor"><DonationEditor /></LayoutWrapper>} />
      <Route path="/DonationDetail" element={<LayoutWrapper currentPageName="DonationDetail"><DonationDetail /></LayoutWrapper>} />
      <Route path="/VendorManagement" element={<LayoutWrapper currentPageName="VendorManagement"><VendorManagement /></LayoutWrapper>} />
      <Route path="/VendorClaim" element={<VendorClaim />} />
      <Route path="/WhyIEstateSalen" element={<WhyIEstateSalen />} />

      {/* ── Knowledge Graph Public Routes ── */}
      <Route path="/estate-sales" element={<CityHubPage />} />
      <Route path="/categories" element={<CategoryHubPage />} />
      <Route path="/brands" element={<BrandHubPage />} />
      <Route path="/blog" element={<BlogIndex />} />
      <Route path="/blog-post" element={<BlogPost />} />
      <Route path="/companies" element={<CompanyProfilePage />} />
      <Route path="/ManualFallbackKit" element={<LayoutWrapper currentPageName="ManualFallbackKit"><ManualFallbackKit /></LayoutWrapper>} />
      <Route path="/CompanyKnowledge" element={<LayoutWrapper currentPageName="CompanyKnowledge"><CompanyKnowledge /></LayoutWrapper>} />
      <Route path="/KnowledgeManager" element={<LayoutWrapper currentPageName="KnowledgeManager"><KnowledgeManager /></LayoutWrapper>} />
      <Route path="/sale-recap" element={<SaleRecapPage />} />
      <Route path="/SaleRecap" element={<SaleRecapPage />} />
      <Route path="/price-guide" element={<PriceGuidePage />} />
      <Route path="/wanted" element={<WantedItemsPage />} />
      <Route path="/WeeklyVideoIntelligence" element={<LayoutWrapper currentPageName="WeeklyVideoIntelligence"><WeeklyVideoIntelligence /></LayoutWrapper>} />
      <Route path="/AdminProbateEngine" element={<LayoutWrapper currentPageName="AdminProbateEngine"><AdminProbateEngine /></LayoutWrapper>} />
      <Route path="/AdminLifeTransitionEngine" element={<LayoutWrapper currentPageName="AdminLifeTransitionEngine"><AdminLifeTransitionEngine /></LayoutWrapper>} />
      <Route path="/AdminContentEngine" element={<LayoutWrapper currentPageName="AdminContentEngine"><AdminContentEngine /></LayoutWrapper>} />
      <Route path="/AdminBlogSelector" element={<LayoutWrapper currentPageName="AdminBlogSelector"><AdminBlogSelector /></LayoutWrapper>} />
      <Route path="/AdminPhase12Deploy" element={<LayoutWrapper currentPageName="AdminPhase12Deploy"><AdminPhase12Deploy /></LayoutWrapper>} />
      <Route path="/AdminBuildReport" element={<LayoutWrapper currentPageName="AdminBuildReport"><AdminBuildReport /></LayoutWrapper>} />
      <Route path="/PropstreamREListings" element={<LayoutWrapper currentPageName="PropstreamREListings"><PropstreamREListings /></LayoutWrapper>} />
      <Route path="/PropstreamREListingImporter" element={<LayoutWrapper currentPageName="PropstreamREListingImporter"><PropstreamREListingImporter /></LayoutWrapper>} />
      <Route path="/agent-listing-estate-sale-request" element={<AgentListingEstateSaleRequest />} />
      <Route path="/claim-business" element={<ClaimBusiness />} />
      <Route path="/ResellerNetwork" element={<ResellerNetwork />} />
      <Route path="/reseller-network" element={<ResellerNetwork />} />
      <Route path="/MyResellerLeads" element={<LayoutWrapper currentPageName="MyResellerLeads"><MyResellerLeads /></LayoutWrapper>} />
      <Route path="/cleanout-network" element={<CleanoutNetwork />} />
      <Route path="/AdminCleanoutLeads" element={<LayoutWrapper currentPageName="AdminCleanoutLeads"><AdminCleanoutLeads /></LayoutWrapper>} />
      <Route path="/LaunchAuditCenter" element={<LayoutWrapper currentPageName="LaunchAuditCenter"><LaunchAuditCenter /></LayoutWrapper>} />
      <Route path="/LaunchCommandCenter" element={<LayoutWrapper currentPageName="LaunchCommandCenter"><LaunchCommandCenter /></LayoutWrapper>} />
      <Route path="/AdminHousioSync" element={<LayoutWrapper currentPageName="AdminHousioSync"><AdminHousioSync /></LayoutWrapper>} />
      <Route path="/ResellerPackupEventEditor" element={<LayoutWrapper currentPageName="ResellerPackupEventEditor"><ResellerPackupEventEditor /></LayoutWrapper>} />
      <Route path="/ResellerPackupEvents" element={<LayoutWrapper currentPageName="ResellerPackupEvents"><ResellerPackupEvents /></LayoutWrapper>} />
      <Route path="/AdminCentralRepository" element={<LayoutWrapper currentPageName="AdminCentralRepository"><AdminCentralRepository /></LayoutWrapper>} />
      <Route path="/AdminItemObservations" element={<LayoutWrapper currentPageName="AdminItemObservations"><AdminItemObservations /></LayoutWrapper>} />
      <Route path="/NotificationAnalytics" element={<LayoutWrapper currentPageName="NotificationAnalytics"><NotificationAnalytics /></LayoutWrapper>} />
      <Route path="/RelationshipHealthDashboard" element={<LayoutWrapper currentPageName="RelationshipHealthDashboard"><RelationshipHealthDashboard /></LayoutWrapper>} />
      <Route path="/RelationshipsDashboard" element={<LayoutWrapper currentPageName="RelationshipsDashboard"><RelationshipsDashboard /></LayoutWrapper>} />
      <Route path="/SuperAgentCommandCenter" element={<LayoutWrapper currentPageName="SuperAgentCommandCenter"><SuperAgentCommandCenter /></LayoutWrapper>} />
      <Route path="/PropstreamAgentLeads" element={<LayoutWrapper currentPageName="PropstreamAgentLeads"><PropstreamAgentLeads /></LayoutWrapper>} />
      <Route path="/agent-request" element={<AgentListingEstateSaleRequest />} />
      <Route path="/agent-request/thank-you" element={<AgentRequestThankYou />} />

      {/* ── Probate SEO Engine Public Routes ── */}
      <Route path="/probate" element={<ProbateHub />} />
      <Route path="/probate/:stateSlug" element={<ProbateStatePage />} />
      <Route path="/probate/:stateSlug/:countySlug" element={<ProbateStatePage />} />
      <Route path="/probate-checklist" element={<EstateChecklist />} />

      {/* ── Life Transition SEO Engine — Static Hubs ── */}
      <Route path="/pre-probate" element={<PreProbateHub />} />
      <Route path="/inherited-property" element={<InheritedPropertyHub />} />
      <Route path="/senior-downsizing" element={<SeniorDownsizingHub />} />
      <Route path="/assisted-living-transition" element={<AssistedLivingHub />} />
      <Route path="/divorce-property-sale" element={<DivorcePropertyHub />} />
      <Route path="/foreclosure-cleanout" element={<ForeclosureCleanoutHub />} />
      <Route path="/estate-cleanout" element={<EstateCleanoutHub />} />
      <Route path="/executor-guide" element={<ExecutorGuideHub />} />
      <Route path="/trustee-guide" element={<TrusteeGuideHub />} />
      <Route path="/heir-guide" element={<HeirGuideHub />} />
      <Route path="/moving-sale" element={<MovingSaleHub />} />
      <Route path="/items" element={<ItemsHub />} />
      <Route path="/items/:itemSlug" element={<ItemDetailPage />} />
      <Route path="/learn" element={<LearnHub />} />
      <Route path="/learn/:articleSlug" element={<LearnHub />} />
      <Route path="/estate-checklist" element={<EstateChecklist />} />
      <Route path="/estate-checklist/:lifeEventSlug" element={<EstateChecklist />} />
      <Route path="/estate-checklist/:lifeEventSlug/:stateSlug" element={<EstateChecklist />} />
      <Route path="/estate-checklist/:lifeEventSlug/:stateSlug/:countySlug" element={<EstateChecklist />} />
      <Route path="/estate-settlement-planner" element={<EstateSettlementPlanner />} />

      {/* ── Life Transition SEO Engine — Dynamic Routes ── */}
      <Route path="/estate-sale-companies" element={<ProviderDirectoryPage directoryType="estate-sale-companies" />} />
      <Route path="/estate-sale-companies/:stateSlug" element={<ProviderDirectoryPage directoryType="estate-sale-companies" />} />
      <Route path="/estate-sale-companies/:stateSlug/:countySlug" element={<ProviderDirectoryPage directoryType="estate-sale-companies" />} />
      <Route path="/probate-realtors" element={<ProviderDirectoryPage directoryType="probate-realtors" />} />
      <Route path="/probate-realtors/:stateSlug" element={<ProviderDirectoryPage directoryType="probate-realtors" />} />
      <Route path="/probate-realtors/:stateSlug/:countySlug" element={<ProviderDirectoryPage directoryType="probate-realtors" />} />
      <Route path="/:lifeEventSlug/:stateSlug" element={<LifeEventStatePage />} />
      <Route path="/:lifeEventSlug/:stateSlug/:countySlug" element={<LifeEventCountyPage />} />

      {/* ── Cool Finds Blog ── */}
      <Route path="/CoolFindsBlog" element={<CoolFindsBlog />} />
      <Route path="/CoolFindsSubmit" element={<CoolFindsSubmit />} />
      <Route path="/cool-finds/:slug" element={<CoolFindsDetail />} />
      <Route path="/AdminCoolFinds" element={<LayoutWrapper currentPageName="AdminCoolFinds"><AdminCoolFinds /></LayoutWrapper>} />
      <Route path="/EstateSaleCompanyDirectory" element={<EstateSaleCompanyDirectory />} />
      <Route path="/AdminMasterOperatorDirectory" element={<LayoutWrapper currentPageName="AdminMasterOperatorDirectory"><AdminMasterOperatorDirectory /></LayoutWrapper>} />
      <Route path="/RealEstateAgentDirectory" element={<RealEstateAgentDirectory />} />
      <Route path="/AdminRealEstateAgentDirectory" element={<LayoutWrapper currentPageName="AdminRealEstateAgentDirectory"><AdminRealEstateAgentDirectory /></LayoutWrapper>} />
      <Route path="/AdminPropstreamAgentEmailDrafts" element={<LayoutWrapper currentPageName="AdminPropstreamAgentEmailDrafts"><AdminPropstreamAgentEmailDrafts /></LayoutWrapper>} />

      {/* ── Community Events (Flea Markets & Antique Shows) ── */}
      <Route path="/CommunityEvents" element={<CommunityEvents />} />
      <Route path="/CommunityEventSubmit" element={<CommunityEventSubmit />} />
      <Route path="/AdminCommunityEvents" element={<LayoutWrapper currentPageName="AdminCommunityEvents"><AdminCommunityEvents /></LayoutWrapper>} />

      {/* ── Mobile Consumer App Routes ── */}
      <Route path="/OnboardingChat" element={<OnboardingChat />} />
      <Route path="/mobile" element={<MobileHome />} />
      <Route path="/mobile/sales" element={<MobileAppShell title="Search"><Pages.EstateSaleFinder /></MobileAppShell>} />
      <Route path="/mobile/marketplace" element={<MobileAppShell title="Marketplace"><Pages.BrowseItems /></MobileAppShell>} />
      <Route path="/mobile/route" element={<MobileAppShell title="Route"><RoutePlanner /></MobileAppShell>} />
      <Route path="/mobile/profile" element={<MobileAppShell title="Profile"><Pages.MyProfile /></MobileAppShell>} />
      <Route path="/mobile/companies" element={<MobileAppShell title="Companies"><EstateSaleCompanyDirectory /></MobileAppShell>} />
      <Route path="/mobile/cool-finds" element={<MobileAppShell title="Cool Finds"><CoolFindsBlog /></MobileAppShell>} />
      <Route path="/mobile/packages" element={<MobileAppShell title="Packages"><Pages.OperatorPackages /></MobileAppShell>} />
      <Route path="/mobile/messages" element={<MobileAppShell title="Messages"><Pages.Messages /></MobileAppShell>} />
      <Route path="/mobile/notifications" element={<MobileAppShell title="Notifications"><Pages.Notifications /></MobileAppShell>} />
      <Route path="/ThankYou" element={<ThankYou />} />
      <Route path="/TerritoryMigrationAudit" element={<LayoutWrapper currentPageName="TerritoryMigrationAudit"><TerritoryMigrationAudit /></LayoutWrapper>} />
      <Route path="/AdminIdentityMonitor" element={<LayoutWrapper currentPageName="AdminIdentityMonitor"><AdminIdentityMonitor /></LayoutWrapper>} />
      <Route path="*" element={<LegacyRouteRedirect />} />
    </Routes>
  );
};


function App() {
  // iOS Safari fix: Radix dropdown triggers (profile menu, bell, messages) open on
  // `pointerdown`, which iOS Safari handles unreliably — first taps get swallowed and
  // users must tap repeatedly. Keeping a passive pointerdown listener on the body
  // engages the pointer system once so every subsequent tap registers correctly.
  // See https://github.com/radix-ui/primitives/issues/2580
  useEffect(() => {
    const engagePointerSystem = () => {};
    document.body.addEventListener('pointerdown', engagePointerSystem, { passive: true });
    return () => document.body.removeEventListener('pointerdown', engagePointerSystem);
  }, []);

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ErrorBoundary>
            <ScrollToTop />
            <NavigationTracker />
            <AuthenticatedApp />
            <GuideAIBotGlobal />
          </ErrorBoundary>
        </Router>
        <Toaster />
        <VisualEditAgent />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App