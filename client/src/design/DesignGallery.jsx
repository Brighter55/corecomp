import { useState } from "react";
import AppHeader from "./AppHeader.jsx";
import AppFooter from "./AppFooter.jsx";
import { Drawer, Modal } from "./Overlay.jsx";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  IconButton,
  Input,
  Monogram,
  NoticeBar,
  RangePills,
  SegmentedControl,
  Select,
  Toggle,
} from "./primitives.jsx";
import { useToast } from "./Toast.jsx";
import BarChart from "./charts/BarChart.jsx";
import LineChart from "./charts/LineChart.jsx";
import Sparkline from "./charts/Sparkline.jsx";
import { Info } from "lucide-react";

const SERIES = {
  labels: ["2022", "2023", "2024", "2025", "2026"],
  revenue: { label: "Revenue", color: "var(--chart-up)", area: true, values: [120, 148, 171, 190, 224] },
  benchmark: { label: "Benchmark", color: "var(--chart-benchmark)", dash: true, values: [120, 132, 140, 149, 160] },
};

const BARS = [
  { label: "Q1", values: { revenue: 120, cost: 70 } },
  { label: "Q2", values: { revenue: 148, cost: 82 } },
  { label: "Q3", values: { revenue: 171, cost: 95 } },
  { label: "Q4", values: { revenue: 224, cost: 110 } },
];

function Section({ title, children }) {
  return (
    <section className="section-pad" style={{ borderBottom: "1px solid var(--hairline)" }}>
      <h2 className="section-title section-title--sm" style={{ marginBottom: 20 }}>{title}</h2>
      <div className="stack-16">{children}</div>
    </section>
  );
}

export default function DesignGallery() {
  const { toast } = useToast();
  const [segment, setSegment] = useState("weekly");
  const [range, setRange] = useState("1Y");
  const [toggle, setToggle] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <AppHeader />
      <main id="main" className="app-main">
        <div className="app-container">
          <Section title="Buttons">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="quiet">Quiet</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
              <IconButton label="More information"><Info className="od-icon" aria-hidden="true" /></IconButton>
            </div>
          </Section>

          <Section title="Badges, chips, controls">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Badge tone="up">+2.18%</Badge>
              <Badge tone="down">-1.42%</Badge>
              <Badge tone="warn">TBA</Badge>
              <Badge tone="muted" dot>Closed</Badge>
              <Chip onRemove={() => toast("Chip removed")}>AAPL</Chip>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
              <SegmentedControl
                label="Calendar view"
                value={segment}
                onChange={setSegment}
                options={[
                  { value: "weekly", label: "Weekly" },
                  { value: "monthly", label: "Monthly" },
                ]}
              />
              <RangePills
                label="Range"
                value={range}
                onChange={setRange}
                options={["1M", "6M", "1Y", "5Y"].map((v) => ({ value: v, label: v }))}
              />
              <Toggle checked={toggle} onChange={setToggle} label="Demo toggle" />
            </div>
          </Section>

          <Section title="Card and notices">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
              <Card className="card-pad card-hover">
                <div className="card-head">
                  <div>
                    <h3 className="card-title">Card title</h3>
                    <p className="card-sub">Supporting line of context</p>
                  </div>
                  <Badge tone="up">+12.4%</Badge>
                </div>
                <p className="card-sub" style={{ marginTop: 12 }}>Body copy inside a standard card.</p>
              </Card>
              <div className="stack-12">
                <NoticeBar>Sample data warning with the default tone.</NoticeBar>
                <NoticeBar tone="info">Informational notice.</NoticeBar>
              </div>
            </div>
          </Section>

          <Section title="Forms and identity">
            <div className="form-grid-2">
              <Field label="Ticker" htmlFor="g-ticker" hint="Enter a symbol like IBM">
                <Input id="g-ticker" placeholder="Symbol" />
              </Field>
              <Field label="Period" htmlFor="g-period">
                <Select id="g-period" defaultValue="annual">
                  <option value="annual">Annual</option>
                  <option value="quarterly">Quarterly</option>
                </Select>
              </Field>
              <Field label="Search" htmlFor="g-error" error="Enter a ticker symbol first." invalid>
                <Input id="g-error" placeholder="Symbol" />
              </Field>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <Monogram symbol="IBM" />
              <Monogram symbol="GOOGL" size="lg" />
              <Monogram symbol="AAPL" size="sm" accent />
              <Avatar name="Ada Lovelace" />
            </div>
            <EmptyState title="Nothing here yet">Empty state body copy.</EmptyState>
          </Section>

          <Section title="Overlays and toast">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Button onClick={() => setModalOpen(true)}>Open modal</Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>Open drawer</Button>
              <Button variant="secondary" onClick={() => toast("Saved. Sample toast message.")}>Show toast</Button>
            </div>
            <Modal
              open={modalOpen}
              onClose={() => setModalOpen(false)}
              title="Share this view"
              description="Anyone with the link sees a read-only copy."
              actions={(
                <>
                  <Button variant="quiet" onClick={() => setModalOpen(false)}>Cancel</Button>
                  <Button onClick={() => setModalOpen(false)}>Copy link</Button>
                </>
              )}
            >
              <Input readOnly value="https://corecomp.cc/share/sample" />
            </Modal>
            <Drawer
              open={drawerOpen}
              onClose={() => setDrawerOpen(false)}
              title="Holding detail"
              meta="IBM &middot; 10 shares"
              actions={<Button size="sm" onClick={() => setDrawerOpen(false)}>Close</Button>}
            >
              <p className="lede">Drawer body content goes here.</p>
            </Drawer>
          </Section>

          <Section title="Charts">
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <Sparkline values={[3, 5, 4, 6, 7, 6, 8, 9, 8, 10]} />
              <Sparkline values={[10, 9, 9, 8, 7, 7, 6, 5, 6, 4]} color="var(--chart-down)" />
            </div>
            <Card className="card-pad">
              <LineChart
                label="Sample revenue chart"
                labels={SERIES.labels}
                series={[SERIES.revenue, SERIES.benchmark]}
                format={(v) => `$${v}M`}
              />
            </Card>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
              <Card className="card-pad">
                <BarChart
                  label="Grouped sample bars"
                  categories={BARS}
                  series={[
                    { key: "revenue", label: "Revenue", color: "var(--chart-up)" },
                    { key: "cost", label: "Cost", color: "var(--chart-invested)" },
                  ]}
                  format={(v) => `$${v}M`}
                  valueLabels
                />
              </Card>
              <Card className="card-pad">
                <BarChart
                  label="Diverging sample bars"
                  categories={[
                    { label: "AAPL", values: { v: 4.2 } },
                    { label: "MSFT", values: { v: 2.8 } },
                    { label: "TSLA", values: { v: -2.1 } },
                    { label: "INTC", values: { v: -5.4 } },
                  ]}
                  colorByValue
                  zeroLine
                  format={(v) => `${v}%`}
                />
              </Card>
            </div>
          </Section>
        </div>
      </main>
      <AppFooter />
    </>
  );
}
