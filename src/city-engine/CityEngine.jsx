import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CityMap from './CityMap.jsx';
import {
  CLUSTERS,
  MODEL_DEFAULTS,
  ROUND_ONE_TARGETS,
  calculateNetworkEconomics,
  calculateStoreEconomics,
  formatRupees,
} from './data.js';

const STAGES = [
  { id: 1, name: 'Anchor', eyebrow: '01 / ANCHOR', title: 'Bengaluru is the starting market.', copy: 'One city. Three proposed operating clusters. No broad expansion before local proof.' },
  { id: 2, name: 'Saturate', eyebrow: '02 / SATURATE', title: 'Depth before breadth.', copy: 'Focus demand around proposed stores in real neighbourhoods. Catchments shown here are modelled radii.' },
  { id: 3, name: 'Optimize', eyebrow: '03 / OPTIMIZE', title: 'Improve the local engine.', copy: 'Every cluster uses the same dark-store and last-mile architecture. Select one to inspect its economics.' },
  { id: 4, name: 'Validate', eyebrow: '04 / VALIDATE', title: 'Test the unit economics.', copy: 'Change simulated orders, contribution and fixed store costs. See the same formula applied to A, B and C.' },
  { id: 5, name: 'Network', eyebrow: '05 / NETWORK', title: 'Connect one operating system.', copy: 'Procurement flows into a shared hub; distribution fans out to stores; bikes serve each catchment.' },
  { id: 6, name: 'Replicate', eyebrow: '06 / REPLICATE', title: 'Prove cluster profitability. Then replicate.', copy: 'A positive model is a gate to validation—not a promise that the next cluster will work.' },
];

const ROUND_ONE_HOME = import.meta.env.VITE_ROUND_ONE_URL || import.meta.env.BASE_URL || '/';

function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  return reduced;
}

function Metric({ label, value, note, accent = false }) {
  return (
    <div className={`city-metric${accent ? ' is-accent' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

function RangeControl({ label, value, min, max, step, onChange, valueText, className = '' }) {
  return (
    <label className={`range-control ${className}`}>
      <span className="range-control-head">
        <span>{label}</span>
        <strong>{valueText}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        aria-valuetext={valueText}
      />
      <span className="range-limits"><span>{min.toLocaleString('en-IN')}</span><span>{max.toLocaleString('en-IN')}</span></span>
    </label>
  );
}

function ClusterSelector({ selectedId, ordersByCluster, onSelect }) {
  return (
    <div className="cluster-selector" role="group" aria-label="Choose a proposed Bengaluru cluster">
      {CLUSTERS.map((cluster) => (
        <button
          className={`cluster-choice${selectedId === cluster.id ? ' is-selected' : ''}`}
          key={cluster.id}
          type="button"
          aria-pressed={selectedId === cluster.id}
          onClick={() => onSelect(cluster.id)}
          style={{ '--cluster-color': cluster.color }}
        >
          <span className="cluster-choice-index">{cluster.label}</span>
          <span className="cluster-choice-place"><strong>{cluster.name}</strong><small>{cluster.zone}</small></span>
          <span className="cluster-choice-orders">{ordersByCluster[cluster.id]}<small>/day · SIM</small></span>
        </button>
      ))}
    </div>
  );
}

function EconomicsPanel({ ordersByCluster, contribution, fixedMonthlyCost, onOrdersChange, onContributionChange, onFixedCostChange, economicsByCluster }) {
  return (
    <div className="economics-controls">
      <div className="economics-knobs">
        <RangeControl
          label="Contribution / order"
          value={contribution}
          min={0}
          max={70}
          step={1}
          onChange={onContributionChange}
          valueText={formatRupees(contribution)}
        />
        <RangeControl
          label="Fixed cost / store / month"
          value={fixedMonthlyCost}
          min={250000}
          max={650000}
          step={10000}
          onChange={onFixedCostChange}
          valueText={formatRupees(fixedMonthlyCost, { compact: true })}
        />
      </div>
      <div className="economics-cluster-list">
        {CLUSTERS.map((cluster) => {
          const economics = economicsByCluster[cluster.id];
          const positive = economics.monthlyResult >= 0;
          return (
            <div className="economics-cluster" key={cluster.id} style={{ '--cluster-color': cluster.color }}>
              <div className="economics-cluster-heading">
                <span className="economics-cluster-name"><i>{cluster.label}</i>{cluster.name}</span>
                <strong>{ordersByCluster[cluster.id]}<small> ORDERS / DAY</small></strong>
              </div>
              <input
                type="range"
                min={100}
                max={800}
                step={10}
                value={ordersByCluster[cluster.id]}
                onChange={(event) => onOrdersChange(cluster.id, Number(event.target.value))}
                aria-label={`${cluster.name} simulated daily orders`}
                aria-valuetext={`${ordersByCluster[cluster.id]} simulated orders per day`}
              />
              <div className="economics-cluster-footer">
                <span>Break-even {economics.dailyBreakEvenOrders ?? '—'} / day</span>
                <strong className={positive ? 'is-positive' : 'is-negative'}>{formatRupees(economics.monthlyResult, { compact: true, showSign: true })}<small> / MO</small></strong>
              </div>
            </div>
          );
        })}
      </div>
      <p className="control-note">Volumes and monthly costs are simulation inputs. The 30-day month is a model assumption.</p>
    </div>
  );
}

function AssumptionNotes({ contribution, fixedMonthlyCost, networkEconomics }) {
  return (
    <details className="assumption-drawer">
      <summary>Model notes &amp; submitted targets <span aria-hidden="true">＋</span></summary>
      <div className="assumption-content">
        <p><strong>Round 1 proposed targets</strong> — AOV ₹450; merchandise margin 20%; gross profit/order ₹90; delivery/handling fees ₹15; delivery cost ₹40; picking/packaging ₹12; incentives ₹8; wastage/shrinkage ₹5; payment/other variable cost ₹5; contribution/order ₹35; break-even 381 orders/store/day; target 500 orders/store/day. These are model targets, not historical Dunzo performance.</p>
        <p><strong>Simulation inputs</strong> — cluster orders, proposed store pins, ₹{fixedMonthlyCost.toLocaleString('en-IN')} monthly fixed cost per store, ₹{MODEL_DEFAULTS.sharedMonthlyHubCost.toLocaleString('en-IN')} monthly shared hub cost, and a {MODEL_DEFAULTS.catchmentRadiusKm.toFixed(1)} km catchment radius. Current model contribution is {formatRupees(contribution)} / order.</p>
        <p><strong>Formula</strong> — monthly store result = daily orders × contribution/order × 30 − monthly fixed store cost. Daily break-even = fixed monthly store cost ÷ (contribution/order × 30), rounded up to a whole order. Network result = all store contributions − all three store fixed costs − the shared hub cost counted once.</p>
        <p><strong>Geography &amp; routes</strong> — basemap roads, labels and building footprints use OSM-derived map data. Road paths are illustrative road-network routes; vehicle speeds and repetitions are simulated. Supplier-area markers are not verified Reliance facilities. Untagged building heights use a visual estimate.</p>
        <p><strong>Network calculation</strong> — current simulated network result: {formatRupees(networkEconomics.monthlyResult, { compact: true, showSign: true })} / month after counting the hub once.</p>
      </div>
    </details>
  );
}

function StageContent({ stage, selectedCluster, ordersByCluster, contribution, fixedMonthlyCost, economicsByCluster, networkEconomics, allStoresAboveBreakEven, networkPositive, onClusterSelect, onOrdersChange, onContributionChange, onFixedCostChange, onGoToStage }) {
  if (stage === 1) {
    return (
      <div className="stage-content">
        <div className="stage-hero-metrics">
          <Metric label="Market anchor" value="Bengaluru" note="The first city" />
          <Metric label="Operating units" value="3 clusters" note="One shared network" accent />
        </div>
        <p className="stage-supporting-copy">Choose a cluster to focus the map. The store pins and demand profiles are proposed model inputs—not confirmed Dunzo locations or actual results.</p>
        <ClusterSelector selectedId={selectedCluster.id} ordersByCluster={ordersByCluster} onSelect={onClusterSelect} />
      </div>
    );
  }

  if (stage === 2) {
    return (
      <div className="stage-content">
        <ClusterSelector selectedId={selectedCluster.id} ordersByCluster={ordersByCluster} onSelect={onClusterSelect} />
        <div className="catchment-readout" style={{ '--cluster-color': selectedCluster.color }}>
          <span className="readout-index">SELECTED · CLUSTER {selectedCluster.label}</span>
          <strong>{selectedCluster.name}</strong>
          <span>{MODEL_DEFAULTS.catchmentRadiusKm.toFixed(1)} km proposed catchment radius</span>
          <p>The shaded boundary is a simulation circle, not an official neighbourhood or ward boundary.</p>
        </div>
      </div>
    );
  }

  if (stage === 3) {
    const economics = economicsByCluster[selectedCluster.id];
    return (
      <div className="stage-content">
        <ClusterSelector selectedId={selectedCluster.id} ordersByCluster={ordersByCluster} onSelect={onClusterSelect} />
        <div className="selected-cluster-heading" style={{ '--cluster-color': selectedCluster.color }}>
          <span>PROPOSED DARK STORE · SIMULATED</span>
          <strong>{selectedCluster.name}</strong>
          <small>{selectedCluster.zone} · same store + last-mile architecture</small>
        </div>
        <div className="metric-grid">
          <Metric label="Orders / day" value={ordersByCluster[selectedCluster.id].toLocaleString('en-IN')} note="Simulated demand" accent />
          <Metric label="Delivery cost / order" value="₹40" note="Round 1 target" />
          <Metric label="Contribution / order" value={formatRupees(contribution)} note="Model input" />
          <Metric label="Store break-even" value={economics.dailyBreakEvenOrders === null ? '—' : economics.dailyBreakEvenOrders.toLocaleString('en-IN')} note="Orders / day · formula" />
        </div>
        <div className="compact-result-line">
          <span>Simulated store result</span>
          <strong className={economics.monthlyResult >= 0 ? 'is-positive' : 'is-negative'}>{formatRupees(economics.monthlyResult, { compact: true, showSign: true })}<small> / MONTH</small></strong>
        </div>
        <button className="text-action" type="button" onClick={() => onGoToStage(4)}>Adjust the economics <span aria-hidden="true">↗</span></button>
      </div>
    );
  }

  if (stage === 4) {
    return (
      <div className="stage-content">
        <div className="simulation-ribbon"><span className="ribbon-dot" />SIMULATION · NOT DUNZO ACTUALS</div>
        <EconomicsPanel
          ordersByCluster={ordersByCluster}
          contribution={contribution}
          fixedMonthlyCost={fixedMonthlyCost}
          onOrdersChange={onOrdersChange}
          onContributionChange={onContributionChange}
          onFixedCostChange={onFixedCostChange}
          economicsByCluster={economicsByCluster}
        />
      </div>
    );
  }

  if (stage === 5) {
    const positive = networkEconomics.monthlyResult > 0;
    return (
      <div className="stage-content">
        <div className="network-equation" aria-label="Reliance procurement network to hub to three dark-store clusters to last-mile delivery">
          <span>Reliance procurement</span><b>→</b><span>Shared hub</span><b>→</b><span>Stores A · B · C</span><b>→</b><span>Last mile</span>
        </div>
        <div className="network-result">
          <div><span>COMBINED NETWORK · SIMULATED</span><strong className={positive ? 'is-positive' : 'is-negative'}>{formatRupees(networkEconomics.monthlyResult, { compact: true, showSign: true })}<small> / MONTH</small></strong></div>
          <span className={`gate-pill ${positive ? 'is-pass' : 'is-hold'}`}>{positive ? 'POSITIVE IN MODEL' : 'HOLD · MODEL DEFICIT'}</span>
        </div>
        <div className="shared-cost-note"><span className="shared-cost-mark">1×</span><p><strong>{formatRupees(MODEL_DEFAULTS.sharedMonthlyHubCost, { compact: true })} shared hub cost</strong><br />counted once across the three clusters.</p></div>
        <p className="stage-supporting-copy">All route lines and moving vehicles are illustrative flows on OSM-derived roads. Supplier origins are not verified Reliance sites.</p>
      </div>
    );
  }

  return (
    <div className="stage-content">
      <div className={`replication-decision${allStoresAboveBreakEven && networkPositive ? ' is-model-pass' : ' is-model-hold'}`}>
        <span className="decision-kicker">ECONOMIC GATE · SIMULATED</span>
        <strong>{allStoresAboveBreakEven && networkPositive ? 'Eligible for validation' : 'Hold before replication'}</strong>
        <small>{allStoresAboveBreakEven ? 'All stores clear their current model break-even.' : 'At least one store is below its current model break-even.'} {networkPositive ? 'Network surplus is positive after the shared hub cost.' : 'Combined network economics remain negative after the shared hub cost.'}</small>
      </div>
      <div className="replication-checks">
        <div className={allStoresAboveBreakEven ? 'check-row is-met' : 'check-row'}><i>{allStoresAboveBreakEven ? '✓' : '—'}</i><span>All 3 stores ≥ current break-even</span><strong>{allStoresAboveBreakEven ? 'MODEL PASS' : 'NOT YET'}</strong></div>
        <div className={networkPositive ? 'check-row is-met' : 'check-row'}><i>{networkPositive ? '✓' : '—'}</i><span>Network result after one shared hub cost &gt; ₹0</span><strong>{networkPositive ? 'MODEL PASS' : 'NOT YET'}</strong></div>
        <div className="check-row is-pending"><i>···</i><span>Sustain positive results for 3 months</span><strong>VERIFY</strong></div>
        <div className="check-row is-pending"><i>···</i><span>Validate Round 1 service &amp; cash targets</span><strong>VERIFY</strong></div>
      </div>
      <p className="replication-footnote">Three consecutive months and the additional operating checks are proposed validation gates, not Round 1 historical facts. A model pass is not automatic approval to expand.</p>
      <div className="replication-metrics"><Metric label="Target orders / store / day" value={ROUND_ONE_TARGETS.targetOrdersPerStorePerDay.toLocaleString('en-IN')} note="Round 1 target" /><Metric label="Target contribution / order" value={formatRupees(ROUND_ONE_TARGETS.contributionPerOrder)} note="Round 1 target" /></div>
    </div>
  );
}

function formatDistance(distanceM) {
  if (!distanceM) return 'road route';
  return distanceM >= 1000 ? `${(distanceM / 1000).toFixed(1)} km` : `${distanceM} m`;
}

function CityEngine() {
  const reducedMotion = useReducedMotionPreference();
  const [stage, setStage] = useState(1);
  const [selectedClusterId, setSelectedClusterId] = useState('a');
  const [ordersByCluster, setOrdersByCluster] = useState(() => Object.fromEntries(CLUSTERS.map((cluster) => [cluster.id, cluster.orders])));
  const [contribution, setContribution] = useState(ROUND_ONE_TARGETS.contributionPerOrder);
  const [fixedMonthlyCost, setFixedMonthlyCost] = useState(MODEL_DEFAULTS.fixedMonthlyStoreCost);
  const [guidedPlaying, setGuidedPlaying] = useState(false);
  const [guidedStarted, setGuidedStarted] = useState(false);
  const [guidedComplete, setGuidedComplete] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(0);
  const guidedPlayingRef = useRef(false);

  useEffect(() => {
    guidedPlayingRef.current = guidedPlaying;
  }, [guidedPlaying]);

  const economicsByCluster = useMemo(() => Object.fromEntries(CLUSTERS.map((cluster) => [
    cluster.id,
    calculateStoreEconomics({
      dailyOrders: ordersByCluster[cluster.id],
      contributionPerOrder: contribution,
      fixedMonthlyStoreCost: fixedMonthlyCost,
    }),
  ])), [ordersByCluster, contribution, fixedMonthlyCost]);

  const networkEconomics = useMemo(() => calculateNetworkEconomics({
    ordersByCluster,
    contributionPerOrder: contribution,
    fixedMonthlyStoreCost: fixedMonthlyCost,
  }), [ordersByCluster, contribution, fixedMonthlyCost]);

  const selectedCluster = CLUSTERS.find((cluster) => cluster.id === selectedClusterId) ?? CLUSTERS[0];
  const allStoresAboveBreakEven = CLUSTERS.every((cluster) => {
    const breakEven = economicsByCluster[cluster.id].dailyBreakEvenOrders;
    return breakEven !== null && ordersByCluster[cluster.id] >= breakEven;
  });
  const networkPositive = networkEconomics.monthlyResult > 0;
  const currentStage = STAGES[stage - 1];

  const announce = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  const pauseForManualAction = useCallback(() => {
    if (guidedPlayingRef.current) {
      guidedPlayingRef.current = false;
      setGuidedPlaying(false);
      announce('Guided journey paused · manual exploration is in control');
    }
  }, [announce]);

  const goToStage = useCallback((nextStage) => {
    pauseForManualAction();
    setStage(Math.max(1, Math.min(STAGES.length, nextStage)));
  }, [pauseForManualAction]);

  const selectCluster = useCallback((clusterId) => {
    pauseForManualAction();
    setSelectedClusterId(clusterId);
    setToast('');
    setStage((current) => current < 3 ? 3 : current);
  }, [pauseForManualAction]);

  const handleVehicleSelect = useCallback(({ kind, label, distanceM }) => {
    pauseForManualAction();
    const type = kind === 'procurement' ? 'Procurement truck' : kind === 'distribution' ? 'Distribution vehicle' : 'Last-mile bike';
    announce(`${type} · ${label} · ${formatDistance(distanceM)} · simulated movement`);
  }, [announce, pauseForManualAction]);

  const updateOrders = useCallback((clusterId, value) => {
    setOrdersByCluster((current) => ({ ...current, [clusterId]: value }));
  }, []);

  const toggleGuided = () => {
    if (guidedPlaying) {
      guidedPlayingRef.current = false;
      setGuidedPlaying(false);
      announce('Guided journey paused');
      return;
    }

    if (!guidedStarted || guidedComplete) {
      setStage(1);
      setSelectedClusterId('a');
      setGuidedComplete(false);
      setGuidedStarted(true);
    }
    guidedPlayingRef.current = true;
    setGuidedPlaying(true);
  };

  const restartExperience = () => {
    guidedPlayingRef.current = false;
    setGuidedPlaying(false);
    setGuidedStarted(false);
    setGuidedComplete(false);
    setStage(1);
    setSelectedClusterId('a');
    announce('City Engine reset · Bengaluru overview');
  };

  useEffect(() => {
    if (!guidedPlaying) return undefined;
    const timer = window.setTimeout(() => {
      if (stage < STAGES.length) {
        setStage((current) => Math.min(STAGES.length, current + 1));
      } else {
        guidedPlayingRef.current = false;
        setGuidedPlaying(false);
        setGuidedComplete(true);
        announce('Guided journey complete · continue exploring manually');
      }
    }, 5833);
    return () => window.clearTimeout(timer);
  }, [guidedPlaying, stage, announce]);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  const guideLabel = guidedPlaying ? 'Pause tour' : guidedComplete ? 'Replay tour' : guidedStarted ? 'Resume tour' : 'Start 35s tour';

  return (
    <main className="city-engine" data-stage={stage}>
      <CityMap
        stage={stage}
        selectedClusterId={selectedClusterId}
        reducedMotion={reducedMotion}
        onUserAction={pauseForManualAction}
        onSelectCluster={selectCluster}
        onGoToNetwork={() => goToStage(5)}
        onVehicleSelect={handleVehicleSelect}
      />
      <div className="city-engine-vignette" aria-hidden="true" />

      <header className="city-topbar">
        <a className="city-brand" href={ROUND_ONE_HOME} aria-label="Return to the Round 1 Dunzo case study">
          <span className="brand-monogram">D</span>
          <span className="brand-lockup"><strong>DUNZO</strong><small>THE CITY ENGINE</small></span>
        </a>
        <div className="topbar-context"><span>ROUND 02</span><i />BENGALURU, RE-ENGINEERED</div>
        <div className="topbar-actions">
          <span className="live-map-label"><i />LIVE GEOGRAPHIC MODEL</span>
          <a className="round-one-link" href={ROUND_ONE_HOME}>ROUND 1 CASE <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <aside className="stage-panel" aria-labelledby="stage-title">
        <div className="panel-topline">
          <span className="stage-eyebrow">{currentStage.eyebrow}</span>
          <span className="panel-coordinate">12.9° N&nbsp; / &nbsp;77.6° E</span>
        </div>
        <h1 id="stage-title">{currentStage.title}</h1>
        <p className="stage-copy">{currentStage.copy}</p>
        <StageContent
          stage={stage}
          selectedCluster={selectedCluster}
          ordersByCluster={ordersByCluster}
          contribution={contribution}
          fixedMonthlyCost={fixedMonthlyCost}
          economicsByCluster={economicsByCluster}
          networkEconomics={networkEconomics}
          allStoresAboveBreakEven={allStoresAboveBreakEven}
          networkPositive={networkPositive}
          onClusterSelect={selectCluster}
          onOrdersChange={updateOrders}
          onContributionChange={setContribution}
          onFixedCostChange={setFixedMonthlyCost}
          onGoToStage={goToStage}
        />
        <AssumptionNotes contribution={contribution} fixedMonthlyCost={fixedMonthlyCost} networkEconomics={networkEconomics} />
        <div className="panel-disclaimer"><span className="disclaimer-mark">i</span>MODEL OUTPUTS ARE SIMULATED · NOT DUNZO ACTUALS</div>
      </aside>

      <div className="map-legend" aria-label="Map legend">
        <span className="legend-heading">PROPOSED DARK STORES</span>
        {CLUSTERS.map((cluster) => (
          <button key={cluster.id} type="button" onClick={() => selectCluster(cluster.id)} aria-label={`Select Cluster ${cluster.label}, ${cluster.name}`} style={{ '--cluster-color': cluster.color }}>
            <i>{cluster.label}</i><span>{cluster.name}</span>
          </button>
        ))}
        <small><b>H</b> SHARED HUB · SIMULATED</small>
      </div>

      <div className="stage-dock" aria-label="City Engine guided journey controls">
        <div className="dock-heading">
          <span>STRATEGY SEQUENCE</span>
          <span>{String(stage).padStart(2, '0')} <i>/</i> 06</span>
        </div>
        <nav className="stage-steps" aria-label="Navigate between story stages">
          {STAGES.map((item) => (
            <button key={item.id} type="button" className={stage === item.id ? 'stage-step is-active' : 'stage-step'} aria-current={stage === item.id ? 'step' : undefined} onClick={() => goToStage(item.id)}>
              <span>{String(item.id).padStart(2, '0')}</span><strong>{item.name}</strong>
            </button>
          ))}
        </nav>
        <div className="dock-controls">
          <button type="button" className="dock-icon-button" onClick={restartExperience} aria-label="Reset or restart the experience" title="Reset experience"><span aria-hidden="true">↺</span></button>
          <button type="button" className={`tour-button${guidedPlaying ? ' is-playing' : ''}`} onClick={toggleGuided} aria-pressed={guidedPlaying}>
            <span className="tour-button-icon" aria-hidden="true">{guidedPlaying ? 'Ⅱ' : '▶'}</span>{guideLabel}
          </button>
        </div>
      </div>

      {toast && <div className="interaction-toast" role="status" aria-live="polite">{toast}</div>}
      <div className="network-signature" aria-hidden="true"><span>ANCHOR</span><i /> <span>SATURATE</span><i /> <span>PROVE</span><i /> <span>REPLICATE</span></div>
    </main>
  );
}

export default CityEngine;
