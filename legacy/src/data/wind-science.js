/**
 * 风力发电全流程科普内容与仿真工况定义。
 * 与 shared/wind-flow.json 中的 stage.key / part.key 一一对应，
 * 页面按 key 合并，不改变后台可维护的基础字段。
 */

export const STAGE_SCIENCE = {
  "wind-capture": {
    headline: "风是空气的动能，功率随速度的三次方增长",
    intro:
      "风来自大气压差推动的空气水平运动。风吹过叶轮时，并没有“推着”叶片转，而是空气流过翼型上下表面产生压差，合成为升力，升力的切向分量让叶轮旋转。",
    sections: [
      {
        title: "风功率从哪里来",
        body:
          "单位时间内通过叶轮扫风面积的空气动能为 P = ½ρAv³。空气密度 ρ 约 1.225 kg/m³，A 是叶轮扫风面积，v 是轮毂高度处的风速。风速增加一倍，理论功率增加八倍，所以风资源的微小差异会被功率放大。",
        formula: "P = ½ ρ A v³"
      },
      {
        title: "贝茨极限与风能利用系数",
        body:
          "叶轮不能把风能全部取走，否则流过后方的空气速度为零。理想情况下最多约 59.3% 的风能被提取，这个上限叫贝茨极限。真实机组的风能利用系数 Cp 通常在 0.35～0.50，并随叶尖速比和桨距角变化。",
        formula: "Cp,max = 16/27 ≈ 0.593"
      },
      {
        title: "风切变、测风与偏航",
        body:
          "地表摩擦使风速随高度增加，常用幂律描述。轮毂高度处的风速才是机组真正“看到”的风速，因此测风塔、激光雷达和机舱风速仪会共同参与资源评估与运行控制。偏航系统让机舱绕塔筒轴线转动，使叶轮法线尽量对准来流；偏航偏差每增加 10°，捕获功率会明显下降。",
        formula: "v(h) = v(h₀) · (h/h₀)^α"
      }
    ],
    keyPoints: [
      "风速按三次方影响理论功率，低风速区的微小提升也很有价值。",
      "叶片靠翼型升力工作，不是靠风“吹”着转。",
      "偏航对风、桨距调节和变速运行共同决定机组捕风效率。"
    ],
    experiment: {
      title: "改变来流与偏航角",
      description: "调节风速与风向偏角，观察叶轮转速、理论功率和偏航偏差怎样变化。",
      steps: ["把风速从 3 m/s 调到 12 m/s，记录功率变化。", "把风向偏角从 0° 调到 ±30°，观察功率折减。"]
    }
  },
  "rotor-pitch": {
    headline: "三支叶片把风的升力汇成一根主轴的扭矩",
    intro:
      "叶轮由轮毂和三支叶片组成。叶片截面是航空翼型，风流过时上表面流速快、压力低，下表面压力高，压差形成升力；升力的切向分量推动叶轮旋转，轴向分量则表现为推力。",
    sections: [
      {
        title: "叶尖速比与转速",
        body:
          "叶尖速比 λ = ωR/v，表示叶尖线速度与来流速度之比。大型机组通常把 λ 控制在 7～9，使 Cp 接近最优。风速变化时，变速控制会调节转速，让叶轮尽量停留在最佳叶尖速比附近；超过额定风速后，变桨系统开始收桨，限制功率。",
        formula: "λ = ωR / v"
      },
      {
        title: "变桨如何限功率",
        body:
          "每支叶片根部都有独立的变桨轴承和驱动装置。低风速时桨距角接近 0°，叶片以较大迎角捕获风能；高风速时桨距角增大，升力下降、阻力增加，叶轮捕获的功率被限制在额定值附近。三支叶片独立变桨还能降低载荷。",
        formula: "P = ½ρAv³Cp(λ, β)"
      },
      {
        title: "叶片的构造",
        body:
          "叶片由玻璃纤维/碳纤维蒙皮、主梁、腹板和根部连接件组成，内部布置避雷导线。大型叶片长度超过 60 m，叶尖线速度可超过 90 m/s，因此对刚度、疲劳寿命和防雷提出很高要求。",
        formula: "v_tip = ωR"
      }
    ],
    keyPoints: [
      "叶片是翼型，靠升力而不是阻力做功。",
      "变速运行让叶轮追踪最佳叶尖速比。",
      "变桨系统在额定风速以上限制功率并保护机组。"
    ],
    experiment: {
      title: "调节桨距角",
      description: "改变桨距角，观察叶片迎角、理论出力与转速的变化。",
      steps: ["在 9 m/s 风速下把桨距角从 2° 调到 20°。", "比较小桨距与大桨距时的功率和转速。"]
    }
  },
  drivetrain: {
    headline: "低转速、大扭矩，经齿轮箱变成高速小扭矩",
    intro:
      "叶轮转速通常只有每分钟十几转，而发电机需要更高的转速。主轴、主轴承、齿轮箱、制动器和主机架组成传动链，把风轮捕获的机械能传递给发电机。",
    sections: [
      {
        title: "扭矩与功率",
        body:
          "旋转机械的功率等于扭矩乘角速度，P = Tω。叶轮转速低，要传递同样的功率，扭矩就很大；5 MW 机组主轴扭矩可达数百吨·米量级。主轴要有足够的刚度与疲劳寿命，主轴承要承受巨大的径向与轴向载荷。",
        formula: "P = Tω = 2πnT/60"
      },
      {
        title: "齿轮箱的增速比",
        body:
          "常见齿轮箱采用一级行星加两级平行轴结构，增速比约 1:100。叶轮 11 r/min 时，高速轴约 1100 r/min。齿轮箱需要润滑油泵、冷却器和过滤器，振动、油温和油质是重点监测对象。",
        formula: "n_gen = n_rotor × i"
      },
      {
        title: "制动与安全链",
        body:
          "机械制动器通常安装在高速轴侧，用液压或电动驱动。正常停机以变桨顺桨为主，制动器用于维持停机和紧急制动。制动过程要控制减速度，避免齿轮箱和塔筒承受过大的冲击载荷。",
        formula: "E_brake = ½Jω²"
      }
    ],
    keyPoints: [
      "传动链的核心是“低转速大扭矩”到“高转速小扭矩”的转换。",
      "齿轮箱的润滑、冷却与振动监测决定可靠性。",
      "制动器是安全链的一环，正常停机优先使用变桨。"
    ],
    experiment: {
      title: "改变增速比",
      description: "调节齿轮箱增速比，观察高速轴转速、发电机转速与扭矩的变化。",
      steps: ["把增速比从 80 调到 120。", "保持风速不变，比较高速轴转速和发电机出力。"]
    }
  },
  generation: {
    headline: "旋转的磁场，把机械能变成 690 V 交流电",
    intro:
      "发电机把传动链送来的机械能转换为电能。大型风电机组常用双馈异步发电机或永磁同步发电机；无论哪种形式，核心都是转子磁场与定子绕组之间的电磁感应。",
    sections: [
      {
        title: "电磁感应与频率",
        body:
          "导体切割磁感线会产生感应电动势。同步发电机的输出频率与转速、极对数满足 f = np/120。并网机组必须让电压、频率、相位与电网匹配；双馈机组通过转子侧变流器调节励磁，实现变速恒频。",
        formula: "f = n p / 120"
      },
      {
        title: "电压、电流与容量",
        body:
          "机组出口电压常见 690 V。5 MW 机组在额定工况下的定子电流可达数千安培，因此发电机采用水冷或空水冷，机舱内布置冷却风扇和热交换器。电压、电流、绕组温度和轴承温度都是关键监测量。",
        formula: "S = √3 U I"
      },
      {
        title: "从切入到额定",
        body:
          "风速达到切入风速后机组开始并网发电；随着风速增加，控制系统追踪最佳功率；达到额定风速后，变桨限制功率，发电机保持在额定附近运行。切出风速以上，机组顺桨停机以保护结构。",
        formula: "P_elec = η · P_mech"
      }
    ],
    keyPoints: [
      "发电机把旋转机械能转换为交流电，频率由转速和极对数决定。",
      "并网需要电压、频率、相位满足条件。",
      "冷却是大容量发电机持续运行的关键。"
    ],
    experiment: {
      title: "调节励磁与转速",
      description: "改变励磁水平，观察机端电压、电流与输出功率的变化。",
      steps: ["把励磁从 0.8 调到 1.1。", "观察电压、电流和无功功率如何变化。"]
    }
  },
  conversion: {
    headline: "先“整理”电流，再把电压升到 35 kV",
    intro:
      "风力机输出的电压和频率随风速变化，不能直接并入电网。变流器把不稳定的交流电整流为直流，再逆变为频率、电压可控的交流电；箱式变压器把 690 V 升到 35 kV，送入集电线路。",
    sections: [
      {
        title: "AC-DC-AC 变换",
        body:
          "变流器由机侧整流器、直流母线、网侧逆变器组成，核心器件是 IGBT。机侧把发电机输出的变频交流电整流为直流，网侧按电网频率逆变，从而实现变速恒频。直流母线电压、开关频率和调制比共同决定输出波形。",
        formula: "U_dc ≈ 1.35 U_LL"
      },
      {
        title: "电能质量与低电压穿越",
        body:
          "变流器要控制谐波、功率因数和并网电流，还要具备低电压穿越能力：电网电压跌落时，机组在短时间内保持并网并支撑电网，而不是立即脱网。控制算法需要在毫秒级完成检测与限流。",
        formula: "THD = √(ΣU_h²) / U_1"
      },
      {
        title: "箱式变压器",
        body:
          "箱变把 690 V 升到 35 kV，容量通常略大于机组额定容量。箱内集成变压器、高压负荷开关、熔断器、避雷器和低压配电。油浸式箱变需要监测油温、油位，干式箱变则依靠风机散热。",
        formula: "U_2 / U_1 = N_2 / N_1"
      }
    ],
    keyPoints: [
      "变流器让风机的变速交流电变成频率可控的并网交流电。",
      "箱变完成 690 V 到 35 kV 的升压。",
      "低电压穿越和电能质量是并网控制的核心指标。"
    ],
    experiment: {
      title: "调节直流母线",
      description: "改变直流母线电压，观察逆变输出电压、电流与效率的变化。",
      steps: ["把直流母线从 1000 V 调到 1300 V。", "观察输出电压和损耗的变化。"]
    }
  },
  collection: {
    headline: "多台机组的电，在升压站汇流",
    intro:
      "风电场内多台机组通过 35 kV 集电线路汇流到升压站。主变压器把 35 kV 升到 220 kV，高压开关设备、出线构架和中控楼共同完成汇集、保护、计量与调度。",
    sections: [
      {
        title: "集电系统",
        body:
          "箱变高压侧接入 35 kV 集电线路，多条馈线在升压站汇流。集电线路一般采用架空线或电缆，拓扑有放射式、环式和混合式。线路阻抗会产生电压降和功率损耗，损耗与电流平方成正比。",
        formula: "ΔP = 3 I² R"
      },
      {
        title: "主变压器与升压",
        body:
          "主变压器把 35 kV 升到 220 kV，容量按场站装机规模选择。变压器通过电磁感应传递能量，变比等于绕组匝数比。有载分接开关可以在运行中调整二次电压，补偿电网电压波动。",
        formula: "U_2 = U_1 · N_2/N_1"
      },
      {
        title: "保护、计量与调度",
        body:
          "高压开关设备负责正常投切和故障切除，继电保护在毫秒级检测过流、差动、距离等故障。计量系统统计上网电量，SCADA 与调度主站通信，执行有功/无功指令。中控楼还布置 UPS、消防和通信设备。",
        formula: "S = √3 U I"
      }
    ],
    keyPoints: [
      "35 kV 集电线路把多台机组汇流到升压站。",
      "主变压器把电压升到 220 kV，降低远距离输电损耗。",
      "保护、计量和调度系统保证场站安全可控。"
    ],
    experiment: {
      title: "调整主变分接头",
      description: "改变有载分接开关档位，观察低压侧、高压侧电压与无功潮流的变化。",
      steps: ["把分接头从 -2 调到 +2。", "观察 35 kV 侧和 220 kV 侧电压的变化。"]
    }
  },
  grid: {
    headline: "跨过铁塔与导线，清洁电力进入电网",
    intro:
      "升压站出线通过高压输电线路接入电网。电网需要发电与用电实时平衡，频率和电压是运行状态的核心指标；风电场作为并网电源，要接受调度指令并参与调频、调压。",
    sections: [
      {
        title: "交流输电与功率",
        body:
          "三相交流输电的视在功率 S = √3UI，有功功率 P = √3UIcosφ。提高电压可以降低输送同样功率所需的电流，从而减少线路损耗。220 kV 线路把场站电力送到负荷中心或上级变电站。",
        formula: "P = √3 U I cosφ"
      },
      {
        title: "频率、电压与同步",
        body:
          "电网频率由发电与负荷的功率平衡决定，中国交流电网额定频率为 50 Hz。并网前要检测电压幅值、频率和相位，满足条件后合闸；并网后通过有功控制响应频率、通过无功控制支撑电压。",
        formula: "Δf ≈ -ΔP / K"
      },
      {
        title: "风电的并网挑战",
        body:
          "风的间歇性使风电出力波动。电网通过预留备用、负荷预测、储能和需求响应来消纳波动；风电场则通过功率预测、限功率控制和低电压穿越提高友好性。弃风是在电网消纳受限时主动降低风电出力。",
        formula: "E = ∫ P dt"
      }
    ],
    keyPoints: [
      "输电电压越高，线路电流和损耗越小。",
      "电网频率体现发电与负荷的实时平衡。",
      "风电并网需要预测、调节和电网支撑能力。"
    ],
    experiment: {
      title: "观察频率与并网状态",
      description: "调节电网频率，观察并网条件、功率输出与解列/并网状态。",
      steps: ["把频率从 50.00 Hz 调到 49.80 Hz。", "观察频率偏差和并网状态提示。"]
    }
  }
};

export const PART_SCIENCE = {
  foundation: {
    role: "把塔筒、机舱和叶轮的全部载荷传递到地基，抵抗倾覆、滑移和不均匀沉降。",
    structure: "常见为扩展基础或桩基础，由钢筋混凝土承台、锚栓笼、基础环和电缆沟组成。承台埋深与尺寸由地质条件和极端载荷决定。",
    working: "塔筒底部法兰通过预应力锚栓与基础连接。机组运行时，基础同时承受竖向重力、水平风载、倾覆弯矩和疲劳循环；设计时要验算地基承载力、抗倾覆稳定和混凝土裂缝。",
    formula: "M = F · h（倾覆弯矩随高度增加）",
    observe: "观察基础与塔筒法兰的连接；在拆解视图中可以看到锚栓沿圆周均匀布置。"
  },
  tower: {
    role: "把叶轮和机舱抬升到风资源更好的高度，同时承受整机载荷。",
    structure: "大型陆上机组多采用锥形钢塔筒，分成 3～5 段，段间用法兰和高强螺栓连接；内部有爬梯、平台、电缆和照明。",
    working: "塔筒是细长柔性结构，风载、叶轮推力和传动链振动都会引起弯曲与摆动。设计要避开共振区间，并校核屈曲、疲劳和螺栓预紧力。",
    formula: "σ = M / W（弯曲应力）",
    observe: "旋转视角观察塔筒分段法兰；开启拆解可以看到三段塔筒沿高度分离。"
  },
  nacelle: {
    role: "容纳传动链、发电机、变流器和控制设备，保护内部设备免受风雨、盐雾和温差影响。",
    structure: "机舱罩通常由玻璃钢或轻质复合材料制成，内部有主机架、吊车、消防、冷却和照明系统；顶部布置风速风向仪和航空障碍灯。",
    working: "机舱罩本身不承受主要传动载荷，但要为内部设备提供密封、散热和维护空间。机舱内温度、湿度和振动是状态监测的重要参数。",
    formula: "Q = m·c·ΔT（散热负荷）",
    observe: "开启透视或拆解，观察机舱罩与内部齿轮箱、发电机、主轴的空间关系。"
  },
  "yaw-system": {
    role: "驱动机舱绕塔筒轴线旋转，使叶轮始终对准来流方向。",
    structure: "由塔顶偏航轴承、偏航齿圈、多台偏航电机/减速机、制动器和电缆扭转保护组成。",
    working: "控制系统比较风向仪测得的来流方向与机舱朝向，当偏差超过设定阈值时启动偏航电机。偏航过程中要控制速度，避免机舱和塔筒承受过大扭矩；电缆扭转到极限前要反向解缆。",
    formula: "P_yaw ∝ |Δθ|（偏航能耗随偏差增大）",
    observe: "在“风与偏航”仿真中改变风向偏角，观察机舱是否跟随来流转动、偏航偏差如何影响功率。"
  },
  anemometer: {
    role: "测量机舱高度的风速和风向，为偏航、变桨、功率控制和保护提供输入。",
    structure: "常见为三杯式风速仪加风向标，或超声波式风速风向仪；安装在机舱顶部，避开叶轮尾流影响。",
    working: "风杯转速与风速近似成正比，风向标通过电位器或编码器输出角度。超声波式利用声波在顺风/逆风方向的传播时间差计算风速和风向。结冰、雷击和污渍会造成测量偏差。",
    formula: "v ≈ k · n（风杯转速与风速关系）",
    observe: "放大机舱顶部，观察风速风向仪的位置；调节仿真风速，观察测量值变化。"
  },
  "met-mast": {
    role: "在机位附近测量不同高度的风速、风向和湍流，为选址、功率预测和载荷评估提供依据。",
    structure: "由桁架式或圆管式塔架、多层风速计、风向标、温度/气压传感器和数据采集器组成；也可用激光雷达替代部分高度测量。",
    working: "测风塔按不同高度布置传感器，得到风速廓线。通过幂律或对数律推算轮毂高度风速，并结合长期气象数据评估场址资源。",
    formula: "v_h = v_ref · (h/h_ref)^α",
    observe: "观察测风塔与机组的高度关系；理解为什么轮毂高度风速不能直接用地表风速代替。"
  },
  blades: {
    role: "捕获风能，把空气的动能转换为叶轮旋转的机械能。",
    structure: "叶片由翼型蒙皮、主梁、腹板、根部连接件和避雷系统组成，长度可达 60 m 以上，重量从数吨到数十吨。",
    working: "风流过翼型时产生升力，升力的切向分量形成驱动扭矩。叶片根部的变桨轴承可以改变迎角；叶尖线速度很高，对表面质量、平衡和防雷要求严格。",
    formula: "L = ½ρv²C_L·A",
    observe: "旋转到叶片侧面观察翼型弯曲；在“调节桨距角”仿真中观察叶片转动。"
  },
  hub: {
    role: "连接三支叶片与主轴，把叶片的载荷汇集后传给传动链。",
    structure: "轮毂多为铸件，内部布置变桨驱动、轴承、润滑和电气滑环；外面装有导流罩。",
    working: "轮毂承受三支叶片传来的交变载荷，并把扭矩传递给主轴。变桨系统安装在轮毂内，维护人员可以通过轮毂进入。",
    formula: "T = 3 · F_t · r（三支叶片的切向力合成扭矩）",
    observe: "开启拆解，观察轮毂与三支叶片的连接；注意导流罩与内部变桨机构。"
  },
  "pitch-system": {
    role: "独立调节每支叶片的桨距角，控制捕获功率并在停机时顺桨。",
    structure: "由变桨轴承、电动或液压驱动、编码器、后备电源和控制柜组成，安装在轮毂内。",
    working: "控制器根据风速、转速和功率指令计算目标桨距角，三支叶片独立跟踪。安全链触发时，后备电源驱动叶片顺桨，使叶轮停止捕获风能。",
    formula: "β_target = f(P, n, v)",
    observe: "调节桨距角滑块，观察三支叶片同步转动；在高风速下观察功率被限制。"
  },
  "main-shaft": {
    role: "把叶轮的低速大扭矩传递给齿轮箱。",
    structure: "大型实心锻件或空心锻件，材料为高强度合金钢，两端分别连接轮毂和齿轮箱行星架。",
    working: "主轴同时承受扭矩、弯矩和轴向推力。设计要控制应力集中和疲劳裂纹；表面质量、探伤和轴承配合都很关键。",
    formula: "τ = T / W_p（扭转剪应力）",
    observe: "在传动链透视中观察主轴从轮毂延伸到齿轮箱的路径。"
  },
  "main-bearing": {
    role: "支撑主轴，承受叶轮传来的径向和轴向载荷。",
    structure: "常用双列圆锥滚子轴承或调心滚子轴承，配有润滑脂通道、密封和温度传感器。",
    working: "主轴承在低速重载下运行，润滑和密封决定寿命。轴承温度、振动和润滑状态会被在线监测；更换主轴承需要大型吊装。",
    formula: "L_10 = (C/P)^p（额定寿命）",
    observe: "观察主轴承在主轴与机舱主机架之间的位置；拆解后可看到轴承环。"
  },
  gearbox: {
    role: "把叶轮的低转速、大扭矩提升为发电机需要的高转速、小扭矩。",
    structure: "常见为一级行星加两级平行轴齿轮箱，包含行星架、太阳轮、行星轮、内齿圈、平行轴齿轮、轴承和润滑系统。",
    working: "行星级承担大扭矩并实现第一级增速，平行级继续提高转速。齿轮材料、热处理和齿面修形决定承载能力与噪声；润滑油泵、过滤器和冷却器维持润滑与散热。",
    formula: "i = n_in / n_out ≈ 1:100",
    observe: "开启透视观察齿轮啮合；在“改变增速比”仿真中观察高速轴转速变化。"
  },
  brake: {
    role: "在停机、维护和紧急情况下限制或停止传动链旋转。",
    structure: "通常为液压盘式制动器，安装在高速轴侧，由制动盘、夹钳、液压站和控制阀组成。",
    working: "正常停机优先通过变桨顺桨降低风能输入，制动器用于最终停机或紧急制动。制动减速度要受控，避免齿轮箱和塔筒承受冲击；制动器还有失效安全设计。",
    formula: "E = ½Jω²（制动能量）",
    observe: "在传动链拆解中观察制动盘与夹钳的位置；理解为什么它装在高速轴侧。"
  },
  bedplate: {
    role: "支撑传动链和发电机，把载荷传递到塔筒，并保持各部件对中。",
    structure: "大型铸件或焊接结构，布置主轴座、齿轮箱扭力臂、发电机底座和偏航轴承接口。",
    working: "主机架要有足够刚度，避免齿轮箱和发电机因变形而偏载。它同时承受传动链的扭矩反力和叶轮推力，是机舱内的“骨架”。",
    formula: "δ = FL³ / (3EI)（梁的挠度）",
    observe: "开启透视，观察主机架如何把齿轮箱、发电机和塔筒连接起来。"
  },
  generator: {
    role: "把传动链的机械能转换为电能，输出频率和电压满足并网要求。",
    structure: "常见为双馈异步发电机或永磁同步发电机，包含定子、转子、绕组、冷却系统和轴承。",
    working: "转子磁场与定子绕组相对运动产生感应电动势。双馈机组通过转子侧变流器调节励磁，实现变速恒频；永磁机组没有励磁绕组，效率高但需要全功率变流器。",
    formula: "f = n p / 120",
    observe: "开启透视观察定子绕组和转子；在“调节励磁”仿真中观察电压与电流变化。"
  },
  converter: {
    role: "把发电机输出的变频交流电整流为直流，再逆变为频率、电压可控的并网交流电。",
    structure: "由机侧整流器、直流母线电容、网侧逆变器、IGBT 功率模块、电抗器、控制器和冷却系统组成。",
    working: "功率器件按脉宽调制方式高速开关，控制电流的幅值和相位。闭环控制让输出跟踪电网频率与电压，并在故障时提供低电压穿越支撑。",
    formula: "U_dc ≈ 1.35 U_LL",
    observe: "点击变流器并播放“细化拆解演示”，观察柜门、功率模块、母线和电抗器。"
  },
  "tower-cable": {
    role: "把机舱和塔顶的电能、控制信号与安全链传输到塔底。",
    structure: "由动力电缆、控制电缆、光纤、滑环和扭转保护装置组成，沿塔筒内壁敷设。",
    working: "机舱偏航时电缆会扭转，因此需要解缆系统限制扭转圈数。电缆要耐受低温、油污、振动和火灾风险，并与塔筒内的防火封堵配合。",
    formula: "I = S / (√3 U)",
    observe: "沿塔筒观察电缆走向；在偏航仿真中理解电缆扭转保护的必要性。"
  },
  "box-transformer": {
    role: "把机组出口的 690 V 升压到 35 kV，接入集电线路。",
    structure: "箱体内集成变压器、高压负荷开关、熔断器、避雷器、低压配电和测控单元；油浸式箱变还有油箱、散热器和油位计。",
    working: "变压器通过原副边绕组匝数比改变电压，降低线路电流和损耗。箱变容量略大于机组额定容量，运行中要监测油温、负荷和绝缘状态。",
    formula: "U_2/U_1 = N_2/N_1",
    observe: "点击箱变并播放细化拆解，观察铁芯、三相绕组、套管、散热器和风机。"
  },
  collector: {
    role: "把多台机组的 35 kV 电能汇集到升压站母线。",
    structure: "由集电线路、环网柜/开关柜、电缆终端、避雷器和保护装置组成，拓扑可为放射式、环式或混合式。",
    working: "集电线路把分散的机组连接起来，线路阻抗造成电压降和功率损耗。保护装置检测过流、接地和弧光故障，切除故障支路，避免影响整个场站。",
    formula: "ΔP = 3I²R",
    observe: "在场景中观察箱变到升压站的集电线路；理解“多台机组汇流”的路径。"
  },
  "main-transformer": {
    role: "把 35 kV 集电电压升到 220 kV，满足远距离送出。",
    structure: "大型油浸式电力变压器，包含铁芯、三相绕组、油箱、套管、储油柜、散热器、风扇和有载分接开关。",
    working: "原副边绕组通过交变磁场传递能量，变比由匝数决定。有载分接开关在运行中调整高压侧匝数，稳定低压侧电压；油循环和风扇把绕组与铁芯热量带走。",
    formula: "U_2 = U_1 · N_2/N_1",
    observe: "点击主变并播放细化拆解，观察油箱、绕组、套管、储油柜和散热器。"
  },
  "hv-switchgear": {
    role: "在升压站中完成高压电路的正常投切、故障切除和检修隔离。",
    structure: "包括断路器、隔离开关、接地开关、电流/电压互感器、避雷器和保护控制柜，常见 GIS 或 AIS 形式。",
    working: "断路器能在故障电流下开断，隔离开关提供可见断开点。继电保护检测故障并发出跳闸命令，联锁逻辑防止误操作。",
    formula: "I_sc = U / (√3 Z)",
    observe: "观察高压开关设备与主变、出线构架的连接关系。"
  },
  gantry: {
    role: "支撑升压站出线，把高压导线引向输电线路。",
    structure: "钢结构桁架或钢管构架，布置绝缘子串、金具、避雷线和接地装置。",
    working: "出线构架承受导线张力、风载和短路电动力。导线通过绝缘子与构架隔离，构架接地保证雷击和故障时的人身安全。",
    formula: "F = I²L·k（短路电动力）",
    observe: "在升压站场景中观察出线构架与输电铁塔之间的导线。"
  },
  "control-room": {
    role: "集中监控风电场运行，执行调度指令并管理人员安全。",
    structure: "布置 SCADA 服务器、操作员站、通信设备、UPS、消防和空调系统。",
    working: "SCADA 采集机组、箱变、升压站和气象数据，提供报警、趋势、报表和远程控制。中控室还负责工作票、检修管理和应急预案。",
    formula: "可用率 = MTBF / (MTBF + MTTR)",
    observe: "观察中控楼在升压站中的位置；它是场站运行与调度的信息中心。"
  },
  "transmission-line": {
    role: "把升压站的 220 kV 电能输送到电网。",
    structure: "由钢芯铝绞线、地线、绝缘子串、金具、铁塔和基础组成，导线按张力弧垂架设。",
    working: "提高电压可降低输送电流和线路损耗。导线电阻、电晕和绝缘子污闪造成损耗；线路还要承受风、冰、雷击和温度变化。",
    formula: "P_loss = 3I²R",
    observe: "沿出线方向观察导线从构架到铁塔的弧垂与跨越。"
  },
  pylon: {
    role: "支撑高压导线，保持导线对地和对建筑物的安全距离。",
    structure: "常见为格构式角钢塔，包含塔头、横担、塔身、基础和接地装置；导线通过绝缘子串悬挂。",
    working: "铁塔承受导线张力、风载、覆冰和断线冲击。基础要抵抗上拔、下压和水平力；塔身通过螺栓连接，需要定期检查锈蚀和松动。",
    formula: "T = wL² / (8f)（弧垂与张力关系）",
    observe: "在并网送电环节观察输电铁塔的塔头、横担和绝缘子。"
  },
  grid: {
    role: "接收风电并维持电压、频率和功率平衡，是风电场电能最终的落点。",
    structure: "由变电站、输电线路、调度中心和负荷组成；并网点配置计量、保护和通信设备。",
    working: "电网频率由发电与负荷的功率平衡决定，电压由无功平衡决定。风电场并网后接受调度指令，参与有功调节、无功支撑和故障穿越。",
    formula: "P = √3UIcosφ",
    observe: "在“并网送电”仿真中调节频率，观察并网条件与状态提示。"
  }
};

export const STAGE_LABS = {
  "wind-capture": {
    title: "风与偏航",
    intro: "改变来流风速和风向偏角，观察捕风能力与偏航偏差。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "windDirection", label: "风向偏角", min: -45, max: 45, step: 1, unit: "°" }
    ],
    readouts: [
      { key: "rpm", label: "叶轮转速", unit: "r/min", digits: 1 },
      { key: "power", label: "理论功率", unit: "MW", digits: 2 },
      { key: "yaw", label: "偏航偏差", unit: "°", digits: 0 }
    ],
    task: "把偏角调到 ±30°，比较功率折减；再回到 0°，让叶轮重新对风。"
  },
  "rotor-pitch": {
    title: "桨距与升力",
    intro: "改变桨距角，观察叶片迎角与出力如何被调节。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "pitch", label: "桨距角", min: 0, max: 30, step: 0.5, unit: "°" }
    ],
    readouts: [
      { key: "rpm", label: "叶轮转速", unit: "r/min", digits: 1 },
      { key: "pitch", label: "实际桨距", unit: "°", digits: 1 },
      { key: "power", label: "理论功率", unit: "MW", digits: 2 }
    ],
    task: "在 12 m/s 下把桨距从 1° 增加到 25°，观察功率怎样被限制。"
  },
  drivetrain: {
    title: "增速与扭矩",
    intro: "改变齿轮箱增速比，观察高速轴转速和扭矩的转换。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "gearRatio", label: "增速比", min: 60, max: 140, step: 1, unit: ":1" }
    ],
    readouts: [
      { key: "rotorRpm", label: "叶轮转速", unit: "r/min", digits: 1 },
      { key: "genRpm", label: "高速轴转速", unit: "r/min", digits: 0 },
      { key: "torque", label: "主轴扭矩", unit: "MN·m", digits: 2 }
    ],
    task: "把增速比从 80 调到 120，观察高速轴转速与扭矩的反比关系。"
  },
  generation: {
    title: "励磁与机端电压",
    intro: "改变励磁水平，观察发电机电压、电流和出力。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "excitation", label: "励磁水平", min: 0.7, max: 1.15, step: 0.01, unit: "p.u." }
    ],
    readouts: [
      { key: "genRpm", label: "发电机转速", unit: "r/min", digits: 0 },
      { key: "voltage", label: "机端电压", unit: "V", digits: 0 },
      { key: "current", label: "定子电流", unit: "A", digits: 0 }
    ],
    task: "保持风速不变，把励磁从 0.8 调到 1.1，观察电压与电流的变化。"
  },
  conversion: {
    title: "直流母线与逆变",
    intro: "改变直流母线电压，观察变流器输出电压和效率。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "dcVoltage", label: "直流母线", min: 900, max: 1400, step: 10, unit: "V" }
    ],
    readouts: [
      { key: "dcVoltage", label: "直流母线", unit: "V", digits: 0 },
      { key: "acVoltage", label: "逆变输出", unit: "V", digits: 0 },
      { key: "efficiency", label: "变换效率", unit: "%", digits: 1 }
    ],
    task: "把母线电压从 1000 V 调到 1300 V，观察输出电压与效率的变化。"
  },
  collection: {
    title: "升压与分接头",
    intro: "调整主变分接头，观察低压侧和高压侧电压。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "tap", label: "分接头档位", min: -5, max: 5, step: 1, unit: "档" }
    ],
    readouts: [
      { key: "lvVoltage", label: "35 kV 侧", unit: "kV", digits: 2 },
      { key: "hvVoltage", label: "220 kV 侧", unit: "kV", digits: 1 },
      { key: "loss", label: "线路损耗", unit: "%", digits: 2 }
    ],
    task: "把分接头从 -2 调到 +2，观察两侧电压和无功潮流的方向。"
  },
  grid: {
    title: "频率与并网",
    intro: "改变电网频率，观察并网条件与机组状态。",
    controls: [
      { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" },
      { key: "gridFrequency", label: "电网频率", min: 49.5, max: 50.5, step: 0.01, unit: "Hz" }
    ],
    readouts: [
      { key: "gridFrequency", label: "电网频率", unit: "Hz", digits: 2 },
      { key: "power", label: "上网功率", unit: "MW", digits: 2 },
      { key: "status", label: "并网状态", unit: "", digits: 0 }
    ],
    task: "把频率调到 49.80 Hz，观察频率偏差和并网状态；回到 50.00 Hz 再并网。"
  }
};

/** 每个部件都有一项可调工况；页面根据 kind 计算观察值。 */
export const PART_LABS = {
  foundation: { title: "基础载荷", kind: "load", control: { key: "load", label: "极端载荷", min: 40, max: 120, step: 5, unit: "%" } },
  tower: { title: "塔筒载荷", kind: "load", control: { key: "load", label: "塔顶载荷", min: 40, max: 120, step: 5, unit: "%" } },
  nacelle: { title: "舱内散热", kind: "thermal", control: { key: "load", label: "设备负载", min: 20, max: 110, step: 5, unit: "%" } },
  "yaw-system": { title: "偏航对风", kind: "yaw", control: { key: "windDirection", label: "风向偏角", min: -45, max: 45, step: 1, unit: "°" } },
  anemometer: { title: "测风偏差", kind: "measure", control: { key: "windSpeed", label: "来流风速", min: 0, max: 28, step: 0.5, unit: "m/s" } },
  "met-mast": { title: "风切变", kind: "shear", control: { key: "windSpeed", label: "参考风速", min: 0, max: 28, step: 0.5, unit: "m/s" } },
  blades: { title: "叶片升力", kind: "lift", control: { key: "pitch", label: "桨距角", min: 0, max: 30, step: 0.5, unit: "°" } },
  hub: { title: "轮毂载荷", kind: "load", control: { key: "load", label: "交变载荷", min: 40, max: 120, step: 5, unit: "%" } },
  "pitch-system": { title: "变桨响应", kind: "pitch", control: { key: "pitch", label: "目标桨距", min: 0, max: 30, step: 0.5, unit: "°" } },
  "main-shaft": { title: "主轴扭矩", kind: "torque", control: { key: "load", label: "传递扭矩", min: 40, max: 120, step: 5, unit: "%" } },
  "main-bearing": { title: "轴承寿命", kind: "bearing", control: { key: "load", label: "等效载荷", min: 40, max: 120, step: 5, unit: "%" } },
  gearbox: { title: "齿轮增速", kind: "gear", control: { key: "gearRatio", label: "增速比", min: 60, max: 140, step: 1, unit: ":1" } },
  brake: { title: "制动时间", kind: "brake", control: { key: "brakeTime", label: "制动时间", min: 0.5, max: 6, step: 0.5, unit: "s" } },
  bedplate: { title: "主机架刚度", kind: "load", control: { key: "load", label: "传动链载荷", min: 40, max: 120, step: 5, unit: "%" } },
  generator: { title: "励磁与电压", kind: "excitation", control: { key: "excitation", label: "励磁水平", min: 0.7, max: 1.15, step: 0.01, unit: "p.u." } },
  converter: { title: "直流母线", kind: "dc", control: { key: "dcVoltage", label: "母线电压", min: 900, max: 1400, step: 10, unit: "V" } },
  "tower-cable": { title: "电缆载流", kind: "thermal", control: { key: "load", label: "负载率", min: 20, max: 110, step: 5, unit: "%" } },
  "box-transformer": { title: "箱变负载", kind: "transformer", control: { key: "load", label: "负载率", min: 20, max: 110, step: 5, unit: "%" } },
  collector: { title: "集电损耗", kind: "loss", control: { key: "load", label: "集电负载", min: 20, max: 110, step: 5, unit: "%" } },
  "main-transformer": { title: "分接头调压", kind: "tap", control: { key: "tap", label: "分接头档位", min: -5, max: 5, step: 1, unit: "档" } },
  "hv-switchgear": { title: "开断能力", kind: "switch", control: { key: "load", label: "短路电流", min: 20, max: 110, step: 5, unit: "%" } },
  gantry: { title: "出线张力", kind: "tension", control: { key: "load", label: "导线张力", min: 40, max: 120, step: 5, unit: "%" } },
  "control-room": { title: "响应时间", kind: "response", control: { key: "response", label: "调度响应", min: 0.2, max: 3, step: 0.1, unit: "s" } },
  "transmission-line": { title: "线路损耗", kind: "loss", control: { key: "load", label: "输送功率", min: 20, max: 110, step: 5, unit: "%" } },
  pylon: { title: "铁塔风载", kind: "tension", control: { key: "load", label: "风荷载", min: 40, max: 120, step: 5, unit: "%" } },
  grid: { title: "并网频率", kind: "grid", control: { key: "gridFrequency", label: "电网频率", min: 49.5, max: 50.5, step: 0.01, unit: "Hz" } }
};
