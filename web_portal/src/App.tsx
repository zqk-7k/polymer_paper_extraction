
import { Download, FileSearch } from "lucide-react";
import { Button, ConfigProvider, Space, Tooltip } from "antd";
import zhCN from "antd/locale/zh_CN";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { ExtractionProvider, useExtraction } from "./store/extraction";
import { displayPaperTitle } from "./utils/format";
import { EntityDrawer, EvidenceDrawer, PolyInfoComparisonDrawer } from "./components/drawers";

import PortalSidebar, { portalNavItems } from "./components/PortalSidebar";
import PortalBackground from "./components/PortalBackground";

import logoUrl from "./assets/logo2.png";

const pageHeadings: Record<string, { title: string; description: string }> = {
  upload: { title: "文献数据智能抽取", description: "从高分子文献中高效、精准地提取结构、性能与实验数据" },
  history: { title: "历史抽取任务", description: "查看文献抽取进度与历史记录，继续审核已完成的任务" },
  batch: { title: "批处理结果", description: "集中浏览批量文献抽取结果，定位待审核的数据与原文证据" },
  polyinfo: { title: "批次对照", description: "对照不同批次的聚合物数据，查看结构与性能信息的差异" },
  results: { title: "文献抽取结果", description: "浏览文献中的聚合物、样品与性能数据，结合原文证据进行审核" },
  polymer: { title: "聚合物详情", description: "查看聚合物结构、关联样品与性能信息，追溯文献中的数据来源" },
  sample: { title: "样品详情", description: "查看样品配方、加工条件与测试数据，核对对应的原文证据" },
};

function AppShell() {
  const pathname = useLocation().pathname;
  const segment = pathname.split("/")[1] || "upload";
  const heading = pageHeadings[segment] ?? pageHeadings.upload;
  const store = useExtraction();
  const {
    mounted, collapsed, setCollapsed, contextHolder, candidate, dataSource,
    selectedEvidence, setSelectedEvidence, selectedEntity, setSelectedEntity,
    polyInfoComparison, polyInfoComparisonLoading, setPolyInfoComparison,
    pdfUrl, downloadJson,
  } = store;
  const onDetailPage = Boolean(candidate) && ["results", "polymer", "sample"].includes(segment);
  const showCandidateWarning = Boolean(candidate) && candidate.publication.validation_status === "not_validated";
  const candidateTooltip = showCandidateWarning
    ? `候选结果 · 尚未完成科学语义校验。结论仅供人工审核，不可直接入库或统计，请以原文证据与 PDF 为准。${dataSource === "task" ? "（网页抽取）" : dataSource === "batch" ? "（离线批处理）" : dataSource === "sample" ? "（内置示例）" : ""}`
    : candidate ? displayPaperTitle(candidate.paper, "抽取结果") : "抽取结果";

  const navItems = portalNavItems;
  const isActive = (key: string) => segment === key;

  if (!mounted) {
    return (
      <main className="portal-boot" aria-label="正在加载 PolyLit Extractor">
        <div className="boot-logo"><img src={logoUrl} alt="PolyLit" width={52} height={52} /></div>
        <strong>PolyLit Extractor</strong>
        <span>正在加载文献抽取工作台…</span>
      </main>
    );
  }

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: "#2555c4",
          colorInfo: "#2555c4",
          colorSuccess: "#16a34a",
          colorWarning: "#d97706",
          colorError: "#e5484d",
          colorText: "#171717",
          colorTextSecondary: "#6b7280",
          colorBorder: "#e8eaee",
          colorBgLayout: "#f4f5f7",
          colorBgContainer: "#FFFFFF",
          controlHeight: 34,
          borderRadius: 10,
          fontSize: 13,
          fontFamily: 'MiSans, "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
        components: {
          Button: { fontWeight: 600 },
          Table: { headerBg: "#F5F6FA", headerColor: "#394555", cellPaddingBlock: 14, cellPaddingInline: 16 },
          Tabs: { itemSelectedColor: "#2555c4", inkBarColor: "#2555c4", titleFontSize: 15 },
          Pagination: { colorPrimary: "#2555c4", itemActiveBg: "#eef2ff" },
          Segmented: { itemSelectedBg: "#FFFFFF", trackBg: "#EDF1F5" },
        },
      }}
    >
      {contextHolder}
      <div className={`tool-shell precision-ui reference-ui no-topbar ${collapsed ? "is-collapsed" : ""}`}>
        <PortalSidebar collapsed={collapsed} setCollapsed={setCollapsed} segment={segment} />

        <PortalBackground />
        <main className="tool-content" id="main-content" data-page={segment}>
          <div className="portal-page-top">
          <header className="portal-page-header">
            <h1>{heading.title}</h1>
            <p>{heading.description}</p>
          </header>
          {onDetailPage && (
            <div className={segment === "sample" ? "detail-topbar sample-no-back" : "detail-topbar"}>
              <Space>
                <Tooltip placement="bottom" title={candidateTooltip}><span className="detail-help" style={{ display: "inline-grid", placeItems: "center", width: 22, height: 22, borderRadius: "50%", border: showCandidateWarning ? "1px solid #f4c98f" : "1px solid #c3cbd6", background: showCandidateWarning ? "#fff1df" : "transparent", color: showCandidateWarning ? "#a34f05" : "#7b879b", fontSize: 12, fontWeight: 700, lineHeight: 1, cursor: "help" }}>{showCandidateWarning ? "!" : "?"}</span></Tooltip>
                <Button href={pdfUrl} target="_blank" icon={<FileSearch size={15} />}>原文</Button>
                <Button className="start-btn" type="primary" onClick={downloadJson} icon={<Download size={15} />}>导出数据</Button>
              </Space>
            </div>
          )}
          </div>
          {/* candidate-banner 已注释隐藏（sample / results / polymer 页面不再展示）。
          {onDetailPage && (
            <div className="candidate-banner in-content" role="note">
              {showCandidateWarning ? (
                <>
                  <span className="candidate-banner-icon"><AlertTriangle size={15} /></span>
                  <div className="candidate-banner-body"><strong>候选结果 · 尚未完成科学语义校验</strong><span>结论仅供人工审核，不可直接入库或统计。请以原文证据与 PDF 为准。</span></div>
                  {dataSource === "task" && <Tag color="blue">网页抽取</Tag>}{dataSource === "batch" && <Tag color="purple">离线批处理</Tag>}{dataSource === "sample" && <Tag>内置示例</Tag>}
                </>
              ) : (
                <>
                  <span className="candidate-banner-icon is-ok"><CheckCircle2 size={15} /></span>
                  <div className="candidate-banner-body"><strong>{candidate ? displayPaperTitle(candidate.paper, "抽取结果") : "抽取结果"}</strong></div>
                </>
              )}
            </div>
          )}
          */}
          <Outlet />
        </main>

        <nav className="mobile-nav" aria-label="移动端导航">
          {navItems.map((item) => { return <Link key={item.key} to={item.href} className={isActive(item.key) ? "active" : ""}><svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={item.path} strokeLinecap="round" strokeLinejoin="round" /></svg><span>{item.label}</span></Link>; })}
        </nav>
      </div>

      <EvidenceDrawer evidence={selectedEvidence} pdfUrl={pdfUrl} onClose={() => setSelectedEvidence(null)} />
      <EntityDrawer entity={selectedEntity} evidence={candidate?.evidence || []} onEvidence={(item) => { setSelectedEntity(null); setSelectedEvidence(item); }} onClose={() => setSelectedEntity(null)} />
      <PolyInfoComparisonDrawer comparison={polyInfoComparison} loading={polyInfoComparisonLoading} onClose={() => setPolyInfoComparison(null)} />
    </ConfigProvider>
  );
}

import Batch from "./pages/Batch";
import History from "./pages/History";
import PolyInfo from "./pages/PolyInfo";
import Polymer from "./pages/Polymer";
import Results from "./pages/Results";
import Sample from "./pages/Sample";
import Upload from "./pages/Upload";

export default function App() {
  return (
    <ExtractionProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/upload" replace />} />
          <Route path="upload" element={<Upload />} />
          <Route path="history" element={<History />} />
          <Route path="batch" element={<Batch />} />
          <Route path="polyinfo" element={<PolyInfo />} />
          <Route path="results" element={<Results />} />
          <Route path="polymer" element={<Polymer />} />
          <Route path="sample" element={<Sample />} />
          <Route path="*" element={<Navigate to="/upload" replace />} />
        </Route>
      </Routes>
    </ExtractionProvider>
  );
}
