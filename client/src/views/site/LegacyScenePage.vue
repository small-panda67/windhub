<template>
  <div class="flow-page legacy-flow-page">

    <div class="flow-main">
      <section class="flow-intro">
        <div class="container">
          <nav class="flow-breadcrumb" aria-label="面包屑">
            <router-link to="/">首页</router-link><ChevronRight :size="11" />
            <router-link to="/#exhibits">风电展项</router-link><ChevronRight :size="11" />
            <span>单机三维演示{{ selectedTurbineCode ? ` · ${selectedTurbineCode}` : '' }}</span>
          </nav>

          <div class="flow-intro-grid">
            <div class="flow-intro-copy">
              <span class="eyebrow"><i></i>FROM WIND TO GRID / 交互式三维展项</span>
              <h1>风力发电<br /><em>全流程</em></h1>
              <p>沿着一度电的来路，拆开一台 5.0 MW 风电机组。七个环节、二十六个部件，从风的捕获到并网送电，看见能量如何被转换、汇集与输送。</p>
              <div class="flow-intro-actions">
                <a class="btn btn-primary" href="#flow-stage" @click.prevent="scrollToStage">进入三维舞台 <ArrowDown :size="15" /></a>
                <router-link class="btn btn-outline" :to="{ path: '/scene', query: selectedTurbineCode ? { turbine: selectedTurbineCode } : {} }">返回风场总览</router-link>
              </div>
            </div>

            <div class="flow-intro-meta">
              <div class="flow-meta-card">
                <span>STAGES</span>
                <strong>07</strong>
                <em>全流程环节</em>
              </div>
              <div class="flow-meta-card">
                <span>3D PARTS</span>
                <strong>26</strong>
                <em>可交互部件</em>
              </div>
              <div class="flow-meta-card">
                <span>RATED POWER</span>
                <strong>5.0<small>MW</small></strong>
                <em>额定功率</em>
              </div>
              <div class="flow-meta-card">
                <span>ROTOR Ø</span>
                <strong>120<small>m</small></strong>
                <em>叶轮直径</em>
              </div>
            </div>
          </div>

          <div class="flow-intro-note">
            <span>{{ selectedTurbineCode ? `当前风场机位：${selectedTurbineCode} · ` : '' }}示例机组参数：5.0 MW · 叶轮 120 m · 轮毂 120 m · 切入 3 / 额定 12 / 切出 25 m/s</span>
            <span>参数用于科普演示</span>
          </div>
        </div>
      </section>

      <section id="flow-stage" ref="stagePanel" class="flow-stage-section">
        <div class="container">
          <div ref="stageFrame" class="stage-panel">
            <div class="stage-topbar">
              <div class="stage-topbar-main">
                <span class="stage-live"></span>
                <span class="stage-topbar-label">3D MODEL</span>
                <i></i>
                <strong>{{ activeStage.title }}</strong>
                <em>{{ activeStage.subtitle }}</em>
              </div>
              <div class="stage-topbar-actions">
                <span class="stage-status" :class="windState.tone"><i></i>{{ windState.status }}</span>
                <span class="stage-top-data"><Wind :size="12" />{{ formatNumber(windSpeed, 1) }} m/s</span>
                <span class="stage-top-data"><Gauge :size="12" />{{ formatNumber(effectivePower, 2) }} MW</span>
                <span class="stage-source" :class="{ offline: flow.source !== 'database' }" :title="flow.source === 'database' ? '内容来自内容管理数据库' : '当前使用内置演示数据'">
                  <i></i>{{ flow.source === "database" ? "内容库" : "本地演示" }}
                </span>
                <button type="button" @click="helpOpen = true"><CircleHelp :size="14" /><span>说明</span></button>
                <button type="button" @click="toggleFullscreen"><Maximize2 :size="14" /><span>全屏</span></button>
              </div>
            </div>

            <div class="stage-viewport">
              <WindFlowViewer
                ref="viewerRef"
                :flow="flow"
                :wind-speed="windSpeed"
                :wind-direction="windDirection"
                :pitch="pitchOverride"
                :gear-ratio="viewerGearRatio"
                :active-stage-index="stageIndex"
                :selected-key="selectedKey"
                :exploded="exploded / 100"
                :cutaway="cutaway"
                :show-labels="showLabels"
                :show-flows="showFlows"
                :playing="playing"
                :auto-rotate="autoRotate"
                :bloom="bloom"
                :low-quality="lowQuality"
                @ready="onViewerReady"
                @select="onViewerSelect"
                @error="onViewerError"
                @detail-progress="onDetailProgress"
              />

              <aside class="stage-rail" :class="{ 'is-hidden': !railOpen }" aria-label="全流程环节">
                <div class="stage-rail-head">
                  <div class="stage-rail-title">
                    <span class="eyebrow">PROCESS / 07</span>
                    <strong>全流程环节</strong>
                  </div>
                  <button class="stage-panel-hide" type="button" title="隐藏环节栏" aria-label="隐藏环节栏" @click="railOpen = false">
                    <ChevronLeft :size="13" />
                  </button>
                  <div class="stage-progress" aria-hidden="true"><i :style="{ width: stageProgress + '%' }"></i></div>
                </div>
                <ol class="stage-list">
                  <li v-for="(stage, index) in flow.stages" :key="stage.key" :class="{ 'is-active': index === stageIndex, 'is-past': index < stageIndex }">
                    <button type="button" @click="selectStage(index)">
                      <span class="stage-num">{{ pad(index + 1) }}</span>
                      <span class="stage-name"><strong>{{ stage.title }}</strong><em>{{ stage.subtitle }}</em></span>
                      <ChevronRight :size="12" class="stage-caret" />
                    </button>
                    <div v-if="index === stageIndex" class="stage-rail-detail">
                      <div class="stage-rail-metric">
                        <span>{{ stage.metricLabel }}</span>
                        <strong>{{ stage.metricValue }}<small>{{ stage.metricUnit }}</small></strong>
                      </div>
                      <p>{{ stage.summary }}</p>
                    </div>
                  </li>
                </ol>
                <button class="stage-catalog-button" type="button" @click="partsOpen = true">
                  <Boxes :size="14" /><span>部件目录</span><em>{{ flow.parts.length }}</em>
                </button>
                <button class="stage-panel-hide stage-rail-mobile-hide" type="button" title="隐藏环节栏" aria-label="隐藏环节栏" @click="railOpen = false">
                  <ChevronLeft :size="13" />
                </button>
              </aside>

              <aside class="stage-hud" :class="{ 'is-dimmed': !!selectedPart, 'is-hidden': !hudOpen }" aria-label="机组运行数据">
                <div class="stage-hud-head">
                  <span class="stage-hud-dot" :class="windState.tone"></span>
                  <span>实时运行</span>
                  <em>{{ windState.status }}</em>
                  <button class="stage-panel-hide" type="button" title="隐藏运行数据" aria-label="隐藏运行数据" @click="hudOpen = false">
                    <ChevronRight :size="13" />
                  </button>
                </div>
                <div class="stage-metrics">
                  <div><span>风速</span><strong>{{ formatNumber(windSpeed, 1) }}<small>m/s</small></strong></div>
                  <div><span>叶轮转速</span><strong>{{ formatNumber(windState.rpm, 1) }}<small>r/min</small></strong></div>
                  <div><span>有功功率</span><strong>{{ formatNumber(effectivePower, 2) }}<small>MW</small></strong></div>
                  <div><span>桨距角</span><strong>{{ formatNumber(displayPitch, 1) }}<small>°</small></strong></div>
                </div>

                <div class="stage-curve">
                  <header><span>功率曲线</span><em>P / MW</em></header>
                  <svg :viewBox="`0 0 ${chartW} ${chartH}`" role="img" aria-label="风机功率曲线与当前运行点">
                    <line v-for="line in curveGrid" :key="line.y" x1="7" :y1="line.y" :x2="chartW - 7" :y2="line.y" class="stage-curve-grid" />
                    <path :d="curveArea" class="stage-curve-area" />
                    <path :d="curveLine" class="stage-curve-line" />
                    <line :x1="currentPoint.x" y1="8" :x2="currentPoint.x" :y2="chartH - 8" class="stage-curve-cursor" />
                    <circle :cx="currentPoint.x" :cy="currentPoint.y" r="3.4" class="stage-curve-dot" />
                    <text x="7" :y="chartH - 1" class="stage-curve-axis">0</text>
                    <text :x="chartW - 7" :y="chartH - 1" class="stage-curve-axis stage-curve-axis-end">{{ Number(flow.meta.ratedPower).toFixed(1) }} MW</text>
                  </svg>
                  <div class="stage-curve-scale"><span>0</span><span>12</span><span>25 m/s</span></div>
                </div>

                <div class="stage-wind-control">
                  <div class="stage-wind-head">
                    <span><Wind :size="12" />来流风速</span>
                    <strong>{{ formatNumber(windSpeed, 1) }}<small>m/s</small></strong>
                  </div>
                  <input v-model.number="windSpeed" type="range" min="0" max="28" step="0.5" aria-label="调节来流风速" />
                  <div class="stage-wind-ticks"><span>0</span><span>切入 3</span><span>额定 12</span><span>切出 25</span></div>
                </div>

                <div class="stage-hud-foot">
                  <span>并网频率 <b>{{ gridFrequency }}</b> Hz</span>
                  <span>功率因数 <b>0.99</b></span>
                </div>
                <div class="stage-flow-legend">
                  <span><i style="--c: #a8f2ff"></i>风能 / 机械</span>
                  <span><i style="--c: #ffb45e"></i>低压电能</span>
                  <span><i style="--c: #ffd28a"></i>35 kV</span>
                  <span><i style="--c: #8ff5d4"></i>220 kV</span>
                </div>
              </aside>

              <button v-if="!railOpen" class="stage-reopen stage-reopen-left" type="button" title="显示环节栏" @click="railOpen = true">
                <ChevronRight :size="13" /><span>环节</span>
              </button>
              <button v-if="!hudOpen" class="stage-reopen stage-reopen-right" type="button" title="显示运行数据" @click="hudOpen = true">
                <Gauge :size="13" /><span>数据</span>
              </button>

              <div class="stage-dock" aria-label="三维展项控制">
                <button class="stage-play" type="button" :class="{ playing }" :aria-label="playing ? '暂停能量流动画' : '播放能量流动画'" @click="playing = !playing">
                  <Pause v-if="playing" :size="15" />
                  <Play v-else :size="15" />
                </button>
                <div class="stage-explode">
                  <button class="stage-explode-toggle" type="button" :class="{ on: exploded > 50 }" @click="toggleExplode">
                    <Expand :size="13" />{{ exploded > 50 ? "合拢" : "拆解" }}
                  </button>
                  <div class="stage-slider-wrap">
                    <input v-model.number="exploded" type="range" min="0" max="100" step="1" aria-label="调整部件拆解程度" />
                    <span>{{ String(exploded).padStart(2, "0") }}<small>%</small></span>
                  </div>
                </div>
                <span class="stage-dock-divider"></span>
                <div class="stage-toggles">
                  <button type="button" :class="{ on: cutaway }" @click="cutaway = !cutaway"><ScanLine :size="13" /><span>透视</span></button>
                  <button type="button" :class="{ on: showLabels }" @click="showLabels = !showLabels"><Tags :size="13" /><span>标注</span></button>
                  <button type="button" :class="{ on: showFlows }" @click="showFlows = !showFlows"><Zap :size="13" /><span>能量流</span></button>
                  <button type="button" :class="{ on: autoRotate }" @click="autoRotate = !autoRotate"><Orbit :size="13" /><span>环绕</span></button>
                </div>
                <span class="stage-dock-divider"></span>
                <div class="stage-tools">
                  <button type="button" title="适应全部" @click="fitAllView"><Focus :size="13" /><span>全览</span></button>
                  <button type="button" title="复位视角" @click="resetView"><RotateCcw :size="13" /><span>复位</span></button>
                  <button type="button" title="部件目录" @click="partsOpen = true"><Boxes :size="13" /><span>部件</span></button>
                  <button type="button" title="全屏" @click="toggleFullscreen"><Maximize2 :size="13" /><span>全屏</span></button>
                </div>
              </div>

              <Transition name="panel">
                <aside v-if="selectedPart" class="stage-part-panel" aria-label="部件资料">
                  <header>
                    <div>
                      <span class="stage-part-category">{{ selectedPart.category }} / PART</span>
                      <h2>{{ selectedPart.name }}</h2>
                      <em>{{ selectedPart.enName }}</em>
                    </div>
                    <button type="button" aria-label="关闭部件资料" @click="selectedKey = null"><X :size="17" /></button>
                  </header>
                  <div class="stage-part-body">
                    <p class="stage-part-summary">{{ selectedPart.summary }}</p>
                    <section><h3>功能与结构</h3><p>{{ selectedPart.description }}</p></section>
                    <section><h3>工作机理</h3><p>{{ selectedPart.principle }}</p></section>
                    <section v-if="selectedPart.specs.length" class="stage-part-specs">
                      <h3>示例参数</h3>
                      <dl>
                        <div v-for="spec in selectedPart.specs" :key="spec.label"><dt>{{ spec.label }}</dt><dd>{{ spec.value }}</dd></div>
                      </dl>
                    </section>
                    <section v-if="partScience" class="stage-part-science">
                      <h3>在系统中的作用</h3>
                      <p>{{ partScience.role }}</p>
                      <h3>结构与工作</h3>
                      <p>{{ partScience.structure }} {{ partScience.working }}</p>
                      <div class="stage-part-formula"><span>关键关系</span><code>{{ partScience.formula }}</code></div>
                    </section>

                    <section v-if="partLab" class="stage-part-lab">
                      <div class="stage-part-lab-head">
                        <div><h3>{{ partLab.title }}</h3><span>调工况 · 看响应</span></div>
                        <em>PART LAB</em>
                      </div>
                      <div class="stage-part-lab-control">
                        <div class="stage-part-lab-control-head">
                          <label :for="'part-lab-' + selectedKey">{{ partLab.control.label }}</label>
                          <strong>{{ formatPartLabValue() }}<small>{{ partLab.control.unit }}</small></strong>
                        </div>
                        <input
                          :id="'part-lab-' + selectedKey"
                          type="range"
                          :min="partLab.control.min"
                          :max="partLab.control.max"
                          :step="partLab.control.step"
                          :value="partLabValue"
                          @input="onPartLabInput"
                        />
                        <div class="stage-part-lab-scale"><span>{{ partLab.control.min }}</span><span>{{ partLab.control.max }} {{ partLab.control.unit }}</span></div>
                      </div>
                      <div class="stage-part-lab-result">
                        <span>{{ partLabReadout.label }}</span>
                        <strong>{{ partLabReadout.text }}<small>{{ partLabReadout.unit }}</small></strong>
                        <p v-if="partScience">{{ partScience.observe }}</p>
                      </div>
                    </section>

                    <section v-if="detailAvailable" class="stage-detail-demo">
                      <div class="stage-detail-head">
                        <div>
                          <h3>细化拆解演示</h3>
                          <span>{{ detailStageLabel }}</span>
                        </div>
                        <button class="stage-detail-play" type="button" @click="toggleDetail">
                          <Pause v-if="detailPlaying" :size="12" />
                          <Play v-else :size="12" />
                          {{ detailPlaying ? "暂停" : detailProgress > 0 && detailProgress < 100 ? "继续" : "播放" }}
                        </button>
                      </div>
                      <input class="stage-detail-range" type="range" min="0" max="100" step="1" :value="detailProgress" aria-label="细化拆解进度" @input="onDetailInput" />
                      <div class="stage-detail-scale"><span>外壳 / 柜门</span><span>铁芯 / 模块</span><span>套管 / 散热</span></div>
                      <div class="stage-detail-actions">
                        <button type="button" @click="resetDetailDemo"><RotateCcw :size="12" />复位</button>
                        <button type="button" @click="focusDetail"><Focus :size="12" />聚焦</button>
                      </div>
                    </section>
                    <div class="stage-part-actions">
                      <button type="button" @click="focusSelected"><Crosshair :size="13" />在模型中定位</button>
                      <button type="button" @click="goToPartStage"><Route :size="13" />所在环节</button>
                    </div>
                    <p class="stage-part-note">参数为 5.0 MW 陆上机组示例值，用于科普展示。</p>
                  </div>
                </aside>
              </Transition>

              <Transition name="fade">
                <div v-if="!sceneReady" class="stage-loader">
                  <div class="stage-loader-card">
                    <div class="stage-loader-ring"><i></i></div>
                    <strong>正在构建风场</strong>
                    <span>5.0 MW · 叶轮 120 m · 7 个环节</span>
                  </div>
                </div>
              </Transition>
            </div>
          </div>

          <div class="stage-caption">
            <span>拖动旋转 · 滚轮缩放 · 点击部件查看资料</span>
            <span>当前：{{ activeStage.title }} · {{ activeStage.metricLabel }} {{ activeStage.metricValue }}{{ activeStage.metricUnit }}</span>
          </div>
        </div>
      </section>

      <section class="flow-lab-section container">
        <div class="flow-lab-heading">
          <div>
            <span class="eyebrow"><i></i>STAGE LAB / 环节仿真</span>
            <h2>{{ activeStage.title }} · {{ stageLab.title }}</h2>
            <p>{{ stageLab.intro }}</p>
          </div>
          <span class="flow-lab-index">{{ pad(stageIndex + 1) }} / 07</span>
        </div>

        <div class="flow-lab-grid">
          <div class="flow-lab-console">
            <div class="flow-lab-panel-head"><span><SlidersHorizontal :size="13" />仿真输入</span><em>拖动调节</em></div>
            <div v-for="control in stageLab.controls" :key="control.key" class="lab-control">
              <div class="lab-control-head">
                <label :for="'lab-' + control.key">{{ control.label }}</label>
                <strong>{{ formatLabValue(control) }}<small>{{ control.unit }}</small></strong>
              </div>
              <input
                :id="'lab-' + control.key"
                type="range"
                :min="control.min"
                :max="control.max"
                :step="control.step"
                :value="stageControlValue(control.key)"
                @input="setStageControl(control.key, $event.target.value)"
              />
              <div class="lab-control-scale"><span>{{ control.min }}</span><span>{{ control.max }} {{ control.unit }}</span></div>
            </div>
            <div class="lab-task">
              <span>本环节任务</span>
              <p>{{ stageLab.task }}</p>
            </div>
            <button class="btn btn-primary btn-sm" type="button" @click="scrollToStage">在三维中观察 <Route :size="13" /></button>
          </div>

          <div class="flow-lab-readouts">
            <div class="flow-lab-panel-head"><span><Gauge :size="13" />观察值</span><em class="live">LIVE</em></div>
            <div v-for="readout in stageLab.readouts" :key="readout.key" class="lab-readout">
              <span>{{ readout.label }}</span>
              <strong>{{ formatStageReadout(readout) }}<small>{{ readout.unit }}</small></strong>
            </div>
            <p class="lab-readout-note">数值与三维场景共用同组参数。调节左侧输入，观察画面、曲线与读数一起变化。</p>
          </div>

          <div class="flow-science">
            <div class="flow-science-head">
              <span class="eyebrow"><i></i>SCIENCE / 原理</span>
              <h3>{{ stageScience.headline }}</h3>
              <p>{{ stageScience.intro }}</p>
            </div>
            <div class="flow-science-sections">
              <article v-for="section in stageScience.sections" :key="section.title">
                <h4>{{ section.title }}</h4>
                <p>{{ section.body }}</p>
                <code>{{ section.formula }}</code>
              </article>
            </div>
            <div class="flow-science-key">
              <span>关键结论</span>
              <ul><li v-for="point in stageScience.keyPoints" :key="point">{{ point }}</li></ul>
            </div>
          </div>
        </div>
      </section>

      <section class="flow-path-section container">
        <SectionHeading
          eyebrow="THE ENERGY PATH / 能量路径"
          title="七个环节，一条能量路径"
          description="从风到达叶轮开始，经过传动、发电、变流、升压与输电，最后进入电网。点击任一环节，三维舞台会切换到对应视角。"
        >
          <template #action><span class="result-count">当前 {{ pad(stageIndex + 1) }} / 07</span></template>
        </SectionHeading>
        <div class="path-strip">
          <button v-for="(stage, index) in flow.stages" :key="stage.key" type="button" :class="{ active: index === stageIndex }" @click="selectStageAndScroll(index)">
            <span class="path-index">{{ pad(index + 1) }}</span>
            <span class="path-dot" :style="{ background: stage.accent }"></span>
            <strong>{{ stage.title }}</strong>
            <em>{{ stage.metricValue }}{{ stage.metricUnit }}</em>
          </button>
        </div>
      </section>

      <section class="flow-stages-section container">
        <SectionHeading
          eyebrow="STAGE NOTES / 环节笔记"
          title="每一个环节，都从一个问题开始"
          description="风怎样被接住？扭矩怎样被放大？电又怎样被送进电网？七个环节的讲解与部件说明都在这里。"
        />
        <div class="stage-card-grid">
          <article v-for="(stage, index) in flow.stages" :key="stage.key" class="stage-card" :class="{ 'is-active': index === stageIndex }">
            <header>
              <span class="stage-card-index">{{ pad(index + 1) }}</span>
              <em>{{ stage.subtitle }}</em>
              <span class="stage-card-metric">{{ stage.metricLabel }} {{ stage.metricValue }}{{ stage.metricUnit }}</span>
            </header>
            <h3>{{ stage.title }}</h3>
            <p class="stage-card-lead">{{ stage.summary }}</p>
            <p class="stage-card-detail">{{ stage.detail }}</p>
            <div class="stage-card-parts">
              <span>关联部件</span>
              <button v-for="key in stage.parts" :key="key" type="button" @click="selectPartFromCard(key, index)">{{ partName(key) }}</button>
            </div>
            <button class="stage-card-action" type="button" @click="selectStageAndScroll(index)">在三维中查看 <ArrowUpRight :size="13" /></button>
          </article>
          <article class="stage-card stage-card-summary">
            <span class="eyebrow light"><i></i>FULL PROCESS / 07 STAGES</span>
            <h3>把七个环节连起来看</h3>
            <p>从捕获风能到并网送电，能量在每一个环节改变形态。回到三维舞台，沿着一条完整的路径再看一遍。</p>
            <div class="stage-card-summary-meta">
              <span>07 环节</span><span>26 部件</span><span>05 能量路径</span>
            </div>
            <button class="btn btn-light btn-sm" type="button" @click="scrollToStage">回到三维舞台 <ArrowUp :size="13" /></button>
          </article>
        </div>
      </section>

      <section class="flow-specs-section">
        <div class="container flow-specs-grid">
          <div class="flow-specs-copy">
            <span class="eyebrow">MACHINE DATA / 机组数据</span>
            <h2>一台 5.0 MW 机组的参数</h2>
            <p>这些参数是三维仿真的基础，也决定了风速、转速、桨距角与功率曲线之间的关系。所有数值均为科普演示用的示例值。</p>
            <router-link class="text-link" to="/vip">会员完整功能 <ArrowUpRight :size="13" /></router-link>
          </div>
          <dl class="spec-grid">
            <div v-for="spec in specList" :key="spec.label">
              <dt>{{ spec.label }}</dt>
              <dd>{{ spec.value }}<small>{{ spec.unit }}</small></dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="flow-guide-section container">
        <div class="guide-grid">
          <article class="guide-card">
            <span class="guide-icon"><MousePointer2 :size="17" /></span>
            <h3>怎样操作</h3>
            <ul>
              <li>按住左键拖动旋转，滚轮缩放，右键拖动平移。</li>
              <li>点击模型部件，右侧会打开结构、机理与示例参数。</li>
              <li>拖动底部“拆解”滑块，或点击“拆解”一键分离部件。</li>
              <li>开启“透视”查看机舱内部；开启“能量流”观察能量路径。</li>
            </ul>
          </article>
          <article class="guide-card">
            <span class="guide-icon"><Info :size="17" /></span>
            <h3>关于内容</h3>
            <p>七个环节与二十六个部件的讲解内容来自旧版三维展项的内置数据，随前端一起发布；新版后台的展项与文章不会改动这里的模型参数。</p>
            <div class="guide-source">
              <span :class="{ offline: flow.source !== 'database' }"><i></i>{{ flow.source === "database" ? "内容库在线" : "本地演示数据" }}</span>
              <router-link to="/vip">会员中心 <ArrowUpRight :size="12" /></router-link>
            </div>
          </article>
        </div>
      </section>
    </div>


    <Transition name="fade">
      <div v-if="helpOpen" class="flow-modal-backdrop" @click.self="helpOpen = false">
        <section class="flow-modal flow-help" role="dialog" aria-modal="true" aria-label="交互说明">
          <header>
            <div><span class="eyebrow">GUIDE / 交互说明</span><h2>怎样探索这台风机</h2></div>
            <button type="button" aria-label="关闭说明" @click="helpOpen = false"><X :size="18" /></button>
          </header>
          <div class="flow-help-grid">
            <article><MousePointer2 :size="17" /><h3>旋转与缩放</h3><p>按住左键拖动旋转，滚轮缩放；右键拖动平移。点击模型部件查看结构说明。</p></article>
            <article><Layers :size="17" /><h3>拆解与透视</h3><p>拖动“拆解”滑块，或点击“拆解”一键分离部件；开启“透视”可以看进机舱内部。</p></article>
            <article><Wind :size="17" /><h3>调节风速</h3><p>在右侧“来流风速”中滑动，观察叶轮转速、桨距角和输出功率如何随来流变化。</p></article>
            <article><Route :size="17" /><h3>跟着电走</h3><p>点击左侧 7 个环节，镜头会依次带你看过捕获、传动、发电、变流、升压和并网。</p></article>
          </div>
          <div class="flow-shortcuts">
            <span><kbd>←</kbd><kbd>→</kbd> 切换环节</span>
            <span><kbd>Space</kbd> 播放 / 暂停能量流</span>
            <span><kbd>E</kbd> 拆解 / 合拢</span>
            <span><kbd>Esc</kbd> 关闭面板</span>
          </div>
        </section>
      </div>
    </Transition>

    <Transition name="fade">
      <div v-if="partsOpen" class="flow-modal-backdrop" @click.self="partsOpen = false">
        <section class="flow-modal flow-catalog" role="dialog" aria-modal="true" aria-label="部件目录">
          <header>
            <div><span class="eyebrow">PART INDEX / {{ flow.parts.length }}</span><h2>部件目录</h2></div>
            <label class="flow-catalog-search">
              <Search :size="15" />
              <input v-model="catalogQuery" type="search" placeholder="搜索部件、类别或英文名" />
            </label>
            <button type="button" aria-label="关闭部件目录" @click="partsOpen = false"><X :size="18" /></button>
          </header>
          <div class="flow-catalog-body">
            <div v-for="group in catalogGroups" :key="group.name" class="flow-catalog-group">
              <h3>{{ group.name }}<span>{{ group.parts.length }}</span></h3>
              <div class="flow-catalog-items">
                <button v-for="part in group.parts" :key="part.key" type="button" @click="selectFromCatalog(part)">
                  <strong>{{ part.name }}</strong>
                  <span>{{ part.enName }}</span>
                  <em>{{ part.summary }}</em>
                </button>
              </div>
            </div>
            <p v-if="!catalogGroups.length" class="flow-catalog-empty">没有找到匹配的部件，换个关键词试试。</p>
          </div>
        </section>
      </div>
    </Transition>

    <Transition name="fade">
      <div v-if="toast" class="flow-toast" role="status">{{ toast }}</div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from "vue";
import { useRoute } from "vue-router";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Boxes,
  ChevronRight,
  ChevronLeft,
  CircleHelp,
  Crosshair,
  Expand,
  Focus,
  Gauge,
  Info,
  Layers,
  Maximize2,
  MousePointer2,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Route,
  ScanLine,
  Search,
  SlidersHorizontal,
  Tags,
  Wind,
  X,
  Zap
} from "lucide-vue-next";


import SectionHeading from "@/components/SectionHeading.vue";
import WindFlowViewer from "@/components/WindFlowViewer.vue";
import { LOCAL_FLOW, buildPowerCurve, computeWindState, fetchWindFlow, formatNumber } from "@/data/legacy-wind-flow.js";
import { PART_LABS, PART_SCIENCE, STAGE_LABS, STAGE_SCIENCE } from "@/data/legacy-wind-science.js";
import "@/styles/legacy-flow-tokens.css";
import "@/styles/legacy-flow-scoped.css";

const CATEGORY_ORDER = ["捕获", "传动", "电气", "控制", "结构", "测风", "安全", "土建", "系统"];
const CHART_W = 238;
const CHART_H = 82;
const chartW = CHART_W;
const chartH = CHART_H;
const CHART_PAD_X = 7;
const CHART_PAD_Y = 8;

const flow = shallowRef(LOCAL_FLOW);
const route = useRoute();
const selectedTurbineCode = computed(() => {
  const code = String(route.query.turbine || "").trim();
  return /^T\d{2}$/i.test(code) ? code.toUpperCase() : "";
});
const viewerRef = ref(null);
const stagePanel = ref(null);
const stageFrame = ref(null);
const stageIndex = ref(0);
const selectedKey = ref(null);
const windSpeed = ref(9.5);
const playing = ref(true);
const exploded = ref(0);
const cutaway = ref(false);
const showLabels = ref(true);
const showFlows = ref(true);
const autoRotate = ref(false);
const bloom = ref(!(window.innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 4));
const lowQuality = ref(window.innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 4);
const sceneReady = ref(false);
const helpOpen = ref(false);
const partsOpen = ref(false);
const catalogQuery = ref("");
const toast = ref("");
const railOpen = ref(true);
const hudOpen = ref(true);
const detailProgress = ref(0);
const detailPlaying = ref(false);
const DETAIL_KEYS = ["converter", "box-transformer", "main-transformer"];
const labValues = reactive({
  windDirection: 0,
  pitch: 2,
  gearRatio: 100,
  excitation: 1,
  dcVoltage: 1100,
  tap: 0,
  gridFrequency: 50
});
const partLabValues = reactive({});
let toastTimer;
let loaderTimer;
let catalogCloseTimer;
let flowController;

const stages = computed(() => flow.value.stages);
const activeStage = computed(() => stages.value[stageIndex.value] || stages.value[0] || { title: "", subtitle: "", summary: "", detail: "", parts: [], metricLabel: "", metricValue: "", metricUnit: "", accent: "#62e0bd" });
const stageLab = computed(() => STAGE_LABS[activeStage.value.key] || { title: "", intro: "", controls: [], readouts: [], task: "" });
const stageScience = computed(() => STAGE_SCIENCE[activeStage.value.key] || { headline: "", intro: "", sections: [], keyPoints: [] });
const selectedPart = computed(() => (selectedKey.value ? flow.value.partMap.get(selectedKey.value) || null : null));
const partScience = computed(() => (selectedKey.value ? PART_SCIENCE[selectedKey.value] || null : null));
const partLab = computed(() => (selectedKey.value ? PART_LABS[selectedKey.value] || null : null));
const windDirection = computed(() => {
  if (selectedKey.value === "yaw-system") return Number(partLabValues["yaw-system"] ?? labValues.windDirection);
  return Number(labValues.windDirection);
});
const pitchOverride = computed(() => {
  if (selectedKey.value === "blades" || selectedKey.value === "pitch-system") {
    return Number(partLabValues[selectedKey.value] ?? 2);
  }
  if (activeStage.value.key === "rotor-pitch") return Number(labValues.pitch);
  return null;
});
const viewerGearRatio = computed(() => {
  if (selectedKey.value === "gearbox") return Number(partLabValues.gearbox ?? labValues.gearRatio);
  return Number(labValues.gearRatio);
});
const partLabValue = computed(() => {
  const key = selectedKey.value;
  const lab = partLab.value;
  if (!key || !lab) return 0;
  return Number(partLabValues[key] ?? defaultPartLabValue(lab));
});
const partLabReadout = computed(() => {
  const lab = partLab.value;
  const value = Number(partLabValue.value);
  if (!lab) return { label: "", text: "", unit: "" };
  switch (lab.kind) {
    case "yaw":
      return { label: "对风捕获系数", text: formatNumber(Math.cos((Math.abs(value) * Math.PI) / 180) ** 2 * 100, 1), unit: "%" };
    case "pitch":
    case "lift":
      return { label: "叶片迎角", text: formatNumber(value, 1), unit: "°" };
    case "gear":
      return { label: "高速轴转速", text: formatNumber(windState.value.rpm * value, 0), unit: "r/min" };
    case "excitation":
      return { label: "机端电压", text: formatNumber(690 * value, 0), unit: "V" };
    case "dc":
      return { label: "逆变输出", text: formatNumber(value / 1.35, 0), unit: "V" };
    case "transformer":
      return { label: "负载损耗", text: formatNumber(0.6 + (value / 100) ** 2 * 1.1, 2), unit: "%" };
    case "tap":
      return { label: "220 kV 侧电压", text: formatNumber(220 * (1 + value * 0.008), 1), unit: "kV" };
    case "grid":
      return { label: "频率偏差", text: formatNumber(value - 50, 2), unit: "Hz" };
    case "load":
      return { label: "部件利用率", text: formatNumber(value, 0), unit: "%" };
    case "thermal":
      return { label: "预计温升", text: formatNumber(22 + value * 0.45, 1), unit: "K" };
    case "torque":
      return { label: "传递扭矩", text: formatNumber(value * 0.62, 2), unit: "MN·m" };
    case "bearing":
      return { label: "相对寿命", text: formatNumber(100 / (value / 100) ** 3, 0), unit: "%" };
    case "brake":
      return { label: "制动距离", text: formatNumber(value * 2.6, 1), unit: "m" };
    case "loss":
      return { label: "线路损耗", text: formatNumber(value * 0.018, 2), unit: "%" };
    case "tension":
      return { label: "导线张力", text: formatNumber(value * 0.85, 1), unit: "kN" };
    case "response":
      return { label: "响应时间", text: formatNumber(value, 1), unit: "s" };
    case "switch":
      return { label: "开断电流", text: formatNumber(value * 0.42, 1), unit: "kA" };
    case "measure":
      return { label: "测量偏差", text: formatNumber(value * 0.012, 2), unit: "m/s" };
    case "shear":
      return { label: "轮毂风速", text: formatNumber(value * 1.12, 1), unit: "m/s" };
    default:
      return { label: "观察值", text: formatNumber(value, 0), unit: "" };
  }
});
const stageParts = computed(() => (activeStage.value.parts || []).map((key) => flow.value.partMap.get(key)).filter(Boolean));
const detailAvailable = computed(() => DETAIL_KEYS.includes(selectedKey.value));
const detailStageLabel = computed(() => {
  const progress = detailProgress.value;
  const transformer = selectedKey.value === "box-transformer" || selectedKey.value === "main-transformer";
  if (progress < 22) return transformer ? "打开箱门与箱盖" : "打开柜门，移开顶盖";
  if (progress < 52) return transformer ? "分离铁芯与三相绕组" : "拉出功率模块";
  if (progress < 80) return transformer ? "展开套管与散热器" : "展开母线与控制单元";
  return "演示完成 · 可拖动滑块回看";
});
const windState = computed(() => computeWindState(windSpeed.value, flow.value.meta));
const yawFactor = computed(() => Math.cos((Math.abs(Number(windDirection.value)) * Math.PI) / 180) ** 3);
const pitchPenalty = computed(() => {
  const manual = pitchOverride.value;
  if (manual === null || manual === undefined) return 1;
  const pitch = Number(manual) || 0;
  return pitch <= 4 ? 1 : Math.max(0.08, 1 - (pitch - 4) * 0.035);
});
const effectivePower = computed(() => Math.max(0, Math.min(windState.value.power * yawFactor.value * pitchPenalty.value, maxPower.value)));
const stageProgress = computed(() => ((stageIndex.value + 1) / Math.max(1, stages.value.length)) * 100);
const gridFrequency = computed(() => (50 + Math.sin(windSpeed.value * 0.7) * 0.006).toFixed(2));
const maxPower = computed(() => Math.max(1, Number(flow.value.meta.ratedPower) || 5));
const displayPitch = computed(() => Number(pitchOverride.value ?? windState.value.pitch));

const specList = computed(() => {
  const meta = flow.value.meta;
  return [
    { label: "额定功率", value: Number(meta.ratedPower).toFixed(1), unit: "MW" },
    { label: "叶轮直径", value: meta.rotorDiameter, unit: "m" },
    { label: "轮毂高度", value: meta.hubHeight, unit: "m" },
    { label: "切入风速", value: Number(meta.cutIn).toFixed(1), unit: "m/s" },
    { label: "额定风速", value: Number(meta.ratedWind).toFixed(1), unit: "m/s" },
    { label: "切出风速", value: Number(meta.cutOut).toFixed(1), unit: "m/s" },
    { label: "发电机出口", value: meta.generatorVoltage, unit: "V" },
    { label: "集电电压", value: meta.towerVoltage, unit: "kV" },
    { label: "送出电压", value: meta.gridVoltage, unit: "kV" },
    { label: "并网频率", value: Number(meta.gridFrequency).toFixed(2), unit: "Hz" }
  ];
});

const curvePoints = computed(() =>
  buildPowerCurve(flow.value.meta)
    .filter((point) => point.speed <= 28)
    .map((point) => ({
      ...point,
      x: CHART_PAD_X + (point.speed / 28) * (CHART_W - CHART_PAD_X * 2),
      y: CHART_H - CHART_PAD_Y - (point.power / maxPower.value) * (CHART_H - CHART_PAD_Y * 2)
    }))
);
const curveLine = computed(() => curvePoints.value.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" "));
const curveArea = computed(() => `${curveLine.value} L ${CHART_W - CHART_PAD_X} ${CHART_H - CHART_PAD_Y} L ${CHART_PAD_X} ${CHART_H - CHART_PAD_Y} Z`);
const curveGrid = computed(() => [0.25, 0.5, 0.75].map((ratio) => ({ y: CHART_PAD_Y + ratio * (CHART_H - CHART_PAD_Y * 2) })));
const currentPoint = computed(() => {
  const speed = Math.min(windSpeed.value, 28);
  return {
    x: CHART_PAD_X + (speed / 28) * (CHART_W - CHART_PAD_X * 2),
    y: CHART_H - CHART_PAD_Y - (effectivePower.value / maxPower.value) * (CHART_H - CHART_PAD_Y * 2)
  };
});

const catalogGroups = computed(() => {
  const term = catalogQuery.value.trim().toLocaleLowerCase();
  const groups = new Map();
  for (const part of flow.value.parts) {
    if (term) {
      const haystack = [part.name, part.enName, part.category, part.summary].join(" ").toLocaleLowerCase();
      if (!haystack.includes(term)) continue;
    }
    if (!groups.has(part.category)) groups.set(part.category, []);
    groups.get(part.category).push(part);
  }
  return [...groups.entries()]
    .sort((a, b) => {
      const left = CATEGORY_ORDER.indexOf(a[0]);
      const right = CATEGORY_ORDER.indexOf(b[0]);
      return (left < 0 ? 99 : left) - (right < 0 ? 99 : right);
    })
    .map(([name, parts]) => ({ name, parts }));
});

function pad(value) {
  return String(value).padStart(2, "0");
}

function partName(key) {
  return flow.value.partMap.get(key)?.name || key;
}

function stageControlValue(key) {
  if (key === "windSpeed") return windSpeed.value;
  return labValues[key] ?? 0;
}

function setStageControl(key, value) {
  const next = Number(value);
  if (key === "windSpeed") {
    windSpeed.value = next;
    return;
  }
  labValues[key] = next;
}

function formatLabValue(control) {
  const digits = Number(control.step) < 1 ? 2 : 0;
  return formatNumber(stageControlValue(control.key), digits);
}

function stageReadoutValue(key) {
  switch (key) {
    case "rpm":
      return windState.value.rpm;
    case "power":
      return effectivePower.value;
    case "yaw":
      return Math.abs(Number(labValues.windDirection));
    case "pitch":
      return activeStage.value.key === "rotor-pitch" ? Number(labValues.pitch) : windState.value.pitch;
    case "rotorRpm":
      return windState.value.rpm;
    case "genRpm":
      return windState.value.rpm * Number(labValues.gearRatio);
    case "torque": {
      const omega = (Math.PI * 2 * Math.max(1, windState.value.rpm)) / 60;
      return (effectivePower.value * 1e6) / omega / 1e6;
    }
    case "voltage":
      return 690 * Number(labValues.excitation);
    case "current":
      return (effectivePower.value * 1e6) / Math.max(1, Math.sqrt(3) * 690 * Number(labValues.excitation) * 0.99);
    case "dcVoltage":
      return Number(labValues.dcVoltage);
    case "acVoltage":
      return Number(labValues.dcVoltage) / 1.35;
    case "efficiency":
      return 97.6 - Math.abs(Number(labValues.dcVoltage) - 1100) * 0.003;
    case "lvVoltage":
      return 35 * (1 + Number(labValues.tap) * 0.008);
    case "hvVoltage":
      return 220 * (1 + Number(labValues.tap) * 0.008);
    case "loss":
      return 0.55 + (effectivePower.value / maxPower.value) ** 2 * 1.3;
    case "gridFrequency":
      return Number(labValues.gridFrequency);
    case "status":
      return Math.abs(Number(labValues.gridFrequency) - 50) <= 0.2 ? "并网" : "待同步";
    default:
      return 0;
  }
}

function formatStageReadout(readout) {
  const value = stageReadoutValue(readout.key);
  if (readout.key === "status") return value;
  return formatNumber(value, readout.digits ?? 1);
}

function defaultPartLabValue(lab) {
  const key = lab.control.key;
  if (key === "windDirection") return 0;
  if (key === "pitch") return 2;
  if (key === "gearRatio") return 100;
  if (key === "excitation") return 1;
  if (key === "dcVoltage") return 1100;
  if (key === "tap") return 0;
  if (key === "gridFrequency") return 50;
  if (key === "brakeTime") return 2.5;
  if (key === "response") return 1;
  if (key === "load") return 80;
  return Number(((lab.control.min + lab.control.max) / 2).toFixed(1));
}

function ensurePartLab(key) {
  const lab = PART_LABS[key];
  if (!lab) return;
  if (partLabValues[key] === undefined) partLabValues[key] = defaultPartLabValue(lab);
}

function onPartLabInput(event) {
  if (!selectedKey.value) return;
  partLabValues[selectedKey.value] = Number(event.target.value);
}

function formatPartLabValue() {
  const step = Number(partLab.value?.control.step) || 1;
  return formatNumber(partLabValue.value, step < 1 ? 2 : 0);
}

function resetStageLab(index) {
  const key = stages.value[index]?.key;
  labValues.windDirection = 0;
  if (key === "rotor-pitch") labValues.pitch = 2;
  labValues.gearRatio = 100;
  labValues.excitation = 1;
  labValues.dcVoltage = 1100;
  labValues.tap = 0;
  labValues.gridFrequency = 50;
}

function showToast(message) {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.value = "";
  }, 2800);
}

function onDetailProgress(payload) {
  if (!payload || payload.key === null) {
    detailProgress.value = 0;
    detailPlaying.value = false;
    return;
  }
  detailProgress.value = Math.round((payload.progress || 0) * 100);
  detailPlaying.value = Boolean(payload.playing);
}

function toggleDetail() {
  if (!detailAvailable.value) return;
  if (detailPlaying.value) {
    viewerRef.value?.pauseDetail();
    detailPlaying.value = false;
    return;
  }
  const from = detailProgress.value >= 99 ? 0 : detailProgress.value / 100;
  if (from === 0) detailProgress.value = 0;
  detailPlaying.value = true;
  viewerRef.value?.playDetail(selectedKey.value, { from });
}

function onDetailInput(event) {
  const value = Number(event.target.value);
  detailProgress.value = value;
  detailPlaying.value = false;
  viewerRef.value?.setDetailProgress(selectedKey.value, value / 100);
}

function resetDetailDemo() {
  detailProgress.value = 0;
  detailPlaying.value = false;
  viewerRef.value?.resetDetail();
}

function focusDetail() {
  if (selectedKey.value) viewerRef.value?.focusPart(selectedKey.value, { margin: 2.1, duration: 900 });
}

function onViewerReady() {
  clearTimeout(loaderTimer);
  loaderTimer = setTimeout(() => {
    sceneReady.value = true;
  }, 180);
}

function onViewerError(message) {
  sceneReady.value = true;
  showToast(message || "三维场景暂时无法启动");
}

function onViewerSelect(key) {
  selectedKey.value = key || null;
}

watch(selectedKey, (key, previous) => {
  ensurePartLab(key);
  if (key !== previous) {
    detailProgress.value = 0;
    detailPlaying.value = false;
    viewerRef.value?.resetDetail();
  }
  if (DETAIL_KEYS.includes(key)) {
    nextTick(() => viewerRef.value?.focusPart(key, { margin: 2.05, duration: 900 }));
  }
});

watch(stageIndex, (index) => {
  resetStageLab(index);
  const url = new URL(window.location.href);
  if (index === 0) url.searchParams.delete("stage");
  else url.searchParams.set("stage", String(index + 1));
  window.history.replaceState(null, "", url);
});

function scrollToStage() {
  stagePanel.value?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function selectStage(index, { scroll = false } = {}) {
  const next = Math.max(0, Math.min(index, stages.value.length - 1));
  if (next === stageIndex.value) {
    if (scroll) scrollToStage();
    else viewerRef.value?.focusStage(next);
    return;
  }
  stageIndex.value = next;
  selectedKey.value = null;
  cutaway.value = next === 2 || next === 3;
  if (scroll) nextTick(scrollToStage);
}

function selectStageAndScroll(index) {
  selectStage(index);
  cutaway.value = [2, 3].includes(index);
  nextTick(scrollToStage);
}

function selectPart(key, focus = false) {
  if (!key) {
    selectedKey.value = null;
    return;
  }
  if (["gearbox", "generator", "main-shaft", "main-bearing", "brake", "bedplate", "pitch-system", "hub"].includes(key)) {
    cutaway.value = true;
  }
  selectedKey.value = key;
  if (focus) nextTick(() => viewerRef.value?.focusPart(key));
}

function selectPartFromCard(key, stageIdx) {
  selectStage(stageIdx);
  cutaway.value = [2, 3].includes(stageIdx);
  selectedKey.value = key;
  nextTick(() => {
    viewerRef.value?.focusPart(key);
    scrollToStage();
  });
}

function selectFromCatalog(part) {
  partsOpen.value = false;
  catalogQuery.value = "";
  const stage = stages.value.findIndex((item) => item.parts.includes(part.key));
  if (stage >= 0) stageIndex.value = stage;
  clearTimeout(catalogCloseTimer);
  catalogCloseTimer = setTimeout(() => {
    selectPart(part.key);
    nextTick(() => {
      viewerRef.value?.focusPart(part.key, { margin: 2.05, duration: 900 });
      scrollToStage();
    });
  }, 80);
}

function focusSelected() {
  if (selectedKey.value) viewerRef.value?.focusPart(selectedKey.value);
}

function goToPartStage() {
  const part = selectedPart.value;
  if (!part) return;
  let index = stages.value.findIndex((stage) => stage.parts.includes(part.key));
  if (index < 0) index = stages.value.findIndex((stage) => stage.key === part.stageKey);
  if (index < 0) return;
  stageIndex.value = index;
  cutaway.value = [2, 3].includes(index);
  nextTick(() => viewerRef.value?.focusPart(part.key));
}

function toggleExplode() {
  if (exploded.value > 50) {
    exploded.value = 0;
    nextTick(() => viewerRef.value?.focusStage(stageIndex.value));
  } else {
    exploded.value = 100;
    window.setTimeout(() => viewerRef.value?.focusExploded(), 1200);
  }
}

function fitAllView() {
  viewerRef.value?.fitAll();
}

function resetView() {
  exploded.value = 0;
  nextTick(() => {
    viewerRef.value?.focusStage(stageIndex.value, { duration: 900 });
    showToast("视角已复位");
  });
}

async function toggleFullscreen() {
  try {
    const frame = stageFrame.value;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (frame?.requestFullscreen) {
      await frame.requestFullscreen();
      window.setTimeout(() => viewerRef.value?.focusStage(stageIndex.value, { duration: 500 }), 320);
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    showToast("当前浏览器未允许全屏");
  }
}

async function loadFlow() {
  flowController = new AbortController();
  const timeout = window.setTimeout(() => flowController.abort(), 4500);
  try {
    const remote = await fetchWindFlow(flowController.signal);
    flow.value = remote;
    if (selectedKey.value && !remote.partMap.has(selectedKey.value)) selectedKey.value = null;
  } catch {
    // 保留本地演示数据，页面仍可完整浏览。
  } finally {
    window.clearTimeout(timeout);
  }
}

function onKeydown(event) {
  const tag = event.target?.tagName?.toLowerCase();
  const typing = tag === "input" || tag === "textarea" || tag === "select" || event.target?.isContentEditable;
  if (event.key === "Escape") {
    if (partsOpen.value) {
      partsOpen.value = false;
      return;
    }
    if (helpOpen.value) {
      helpOpen.value = false;
      return;
    }
    if (selectedKey.value) {
      selectedKey.value = null;
      return;
    }
  }
  if (typing && event.key !== "Escape") return;
  if (event.key === "ArrowRight") {
    event.preventDefault();
    selectStage(stageIndex.value + 1, { scroll: true });
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    selectStage(stageIndex.value - 1, { scroll: true });
  } else if (event.code === "Space") {
    event.preventDefault();
    playing.value = !playing.value;
  } else if (event.key === "e" || event.key === "E") {
    toggleExplode();
  } else if (event.key === "f" || event.key === "F") {
    toggleFullscreen();
  }
}

function handleWindowResize() {
  lowQuality.value = window.innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 4;
}

onMounted(() => {
  const queryStage = Number(new URLSearchParams(window.location.search).get("stage"));
  if (Number.isInteger(queryStage) && queryStage >= 1 && queryStage <= stages.value.length) {
    stageIndex.value = queryStage - 1;
    cutaway.value = [2, 3].includes(stageIndex.value);
    nextTick(() => window.setTimeout(scrollToStage, 380));
  }
  loadFlow();
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  flowController?.abort();
  clearTimeout(toastTimer);
  clearTimeout(loaderTimer);
  clearTimeout(catalogCloseTimer);
  window.removeEventListener("keydown", onKeydown);
  window.removeEventListener("resize", handleWindowResize);
});
</script>






