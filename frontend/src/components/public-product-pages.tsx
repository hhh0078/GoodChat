/** 文件作用说明：以真实产品界面和可核对的接待示例呈现 GoodChat 官网功能与场景。 */
import type { Translator } from "@/i18n/runtime";
import Link from "@/i18n/link";
import Image from "next/image";
import {
  ApartmentOutlined,
  ArrowRightOutlined,
  CheckOutlined,
  FileTextOutlined,
  LinkOutlined,
  MessageOutlined,
  RobotOutlined,
  SkinOutlined,
  TeamOutlined,
} from "./public-icons";
import styles from "./public-product-pages.module.css";

export const productPageCopy = {
  features: {
    title: "在线客服系统功能：AI 回复、人工工作台与网站接入",
    headline: "网站在线客服，从接入到跟进",
    lead: "用悬浮窗、咨询链接或二维码接待访客。客服在一个工作台处理消息和客户资料，AI 根据你发布的知识回答，复杂问题交给人工。",
  },
  solutions: {
    title: "网站客服使用场景：电商售后、企业咨询与多门店接待",
    headline: "把客服接进你的业务流程",
    lead: "从电商售后、软件咨询到培训报名与多门店接待，按业务设置咨询入口、知识库和负责跟进的团队。",
  },
};

const features = [
  {
    id: "section-1",
    label: "AI 客服",
    icon: RobotOutlined,
    title: "让 AI 按你的业务知识回答",
    lead: "为产品、售前和售后分别发布知识库。按客服或接待策略设定机器人，结合可用的图文、音视频话术回答。",
    details: [
      "自动模式直接回复，辅助模式先生成草稿，由客服确认。",
      "资料不足或访客要求人工时，可转入人工接待。接管后暂停 AI 回复。",
      "按实际模型用量计费，可设置运行时段、轮数和每日预算。",
    ],
  },
  {
    id: "section-2",
    label: "网站接入",
    icon: LinkOutlined,
    title: "一个工作空间，多个访客入口",
    lead: "给官网、投放页和门店创建各自的咨询入口。网站可嵌入悬浮窗，站外可分享独立链接或二维码。",
    details: [
      "每个入口独立配置来源、接待范围和访客页面。",
      "手机与电脑都能咨询，客服可按来源查找记录。",
      "收集咨询信息时，可发送带必填和选填字段的快捷回复表单。",
    ],
  },
  {
    id: "section-3",
    label: "团队接待",
    icon: TeamOutlined,
    title: "把会话交给合适的客服",
    lead: "按客服组、接待资格、在线状态和接待容量安排咨询。客服在工作台处理排队、转接、关闭和后续跟进。",
    details: [
      "可使用自动分配或人工领取，也支持指定客服。",
      "会话支持文字、图片、文件和语音，客服可使用团队或个人快捷回复。",
      "跟进时查看权限范围内的历史消息、客户标签与内部备注。",
    ],
  },
  {
    id: "section-4",
    label: "品牌与运营",
    icon: SkinOutlined,
    title: "把访客页面和日常运营管起来",
    lead: "在同一套系统维护品牌页面、服务规则和团队数据。用独立入口区分业务，用报表看清各入口的接待情况。",
    details: [
      "七套响应式访客模板支持可视化编辑、源码编辑、预览发布和版本回滚。",
      "使用欢迎语、关键词回复、离线留言和服务评价辅助接待。",
      "按日期、成员和渠道查看咨询量、等待时间等指标，按权限导出记录。",
    ],
  },
] as const;

const scenarios = [
  {
    id: "section-1",
    label: "电商售前与售后",
    icon: MessageOutlined,
    title: "把商品咨询和售后跟进分开",
    lead: "顾客在商品页打开客服窗，查询规格、配送或退换政策。客服需要进一步核实时，可在会话里发送表单收集必要信息。",
    steps: [
      "为商品页与售后页设置独立入口",
      "让 AI 参考已发布的配送和售后说明",
      "收集申请信息并由人工跟进",
    ],
    image: "commerce",
    width: 1122,
    height: 886,
    caption: "电商售后访客页面",
    feature: "section-2",
  },
  {
    id: "section-2",
    label: "软件与企业服务",
    icon: ApartmentOutlined,
    title: "从网站咨询接到售前和技术支持",
    lead: "访客了解产品时，AI 可从功能、部署和使用指南里查找答案。遇到需要判断的方案或问题，再转给负责的客服。",
    steps: ["区分售前咨询和技术支持", "为各入口准备对应知识库", "把会话和已有沟通背景带给人工"],
    image: "business",
    width: 1368,
    height: 797,
    caption: "企业服务访客页面",
    feature: "section-1",
  },
  {
    id: "section-3",
    label: "教育与服务机构",
    icon: FileTextOutlined,
    title: "先讲清流程，再收集后续需求",
    lead: "在课程介绍或服务说明页接待咨询。先说明课程安排、所需材料或服务流程，再通过快捷回复表单登记跟进需求。",
    steps: ["按课程或服务主题维护说明", "用知识库回答常见问题", "将表单与沟通记录留在同一会话"],
    image: "education",
    width: 1078,
    height: 908,
    caption: "教育咨询访客页面",
    feature: "section-3",
  },
  {
    id: "more-locations",
    label: "多品牌与多门店",
    icon: TeamOutlined,
    title: "让不同门店使用自己的接待入口",
    lead: "按品牌或门店配置访客页面、二维码和接待组。团队可以查看不同入口的咨询量和等待时间，安排后续跟进。",
    steps: [
      "为品牌和门店设置独立链接与页面",
      "给各入口匹配对应团队和接待容量",
      "按来源查看接待活动与报表",
    ],
    image: "reports",
    width: 1440,
    height: 960,
    caption: "按渠道查看服务统计",
    feature: "section-4",
  },
] as const;

/** ProductActions 提供注册及当前页面相关的下一步路径。 */
function ProductActions({ tr, href, label }: { tr: Translator; href: string; label: string }) {
  return (
    <div className={styles.actions}>
      <Link className={styles.primary} href="/register">
        {tr("免费开始 ")} <ArrowRightOutlined aria-hidden />
      </Link>
      <Link className={styles.secondary} href={href}>
        {tr(label)} <ArrowRightOutlined aria-hidden />
      </Link>
    </div>
  );
}

/** ProductImage 使用公开演示环境的实际截图，并预留渲染尺寸。 */
function ProductImage({
  tr,
  item,
  priority = false,
}: {
  tr: Translator;
  item: { image: string; width: number; height: number; caption: string };
  priority?: boolean;
}) {
  return (
    <figure className={styles.frame}>
      <Image
        src={`/images/product/${item.image}.webp`}
        width={item.width}
        height={item.height}
        alt={tr(item.caption)}
        sizes="(max-width: 800px) 94vw, 640px"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
      />
      <figcaption>
        {tr(item.caption)} <span>{tr("产品演示界面")}</span>
      </figcaption>
    </figure>
  );
}

/** PageDirectory 以原生锚点连接各功能或场景，支持键盘和深链接。 */
function PageDirectory({
  tr,
  items,
}: {
  tr: Translator;
  items: typeof features | typeof scenarios;
}) {
  return (
    <nav className={styles.directory} aria-label={tr("本页目录")}>
      {items.map((item) => (
        <a href={`#${item.id}`} key={item.id}>
          <item.icon aria-hidden /> <span>{tr(item.label)}</span>
        </a>
      ))}
    </nav>
  );
}

/** SetupFlow 展示用户可在后台逐项完成的接待配置。 */
function SetupFlow({ tr, ai = false }: { tr: Translator; ai?: boolean }) {
  const steps = ai
    ? ["发布业务知识", "配置机器人与回复模式", "人工接手复杂问题"]
    : ["创建咨询入口", "分享链接、二维码或嵌入悬浮窗", "分配给团队处理"];
  return (
    <ol className={styles.flow} aria-label={tr(ai ? "AI 客服" : "网站接入")}>
      {steps.map((step, index) => (
        <li key={step}>
          <span aria-hidden>{index + 1}</span>
          <strong>{tr(step)}</strong>
        </li>
      ))}
    </ol>
  );
}

/** ProductFeatures 按 AI、网站接入、团队接待与运营呈现产品能力。 */
export function ProductFeatures({ tr }: { tr: Translator }) {
  const copy = productPageCopy.features;
  return (
    <div className={styles.page} data-public-page="features">
      <header className={styles.featureHero}>
        <div className={`public-width ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{tr("产品功能")}</p>
            <h1>{tr(copy.headline)}</h1>
            <p className={styles.lead}>{tr(copy.lead)}</p>
            <ProductActions tr={tr} href="/solutions" label="查看使用场景" />
          </div>
          <ProductImage
            tr={tr}
            priority
            item={{
              image: "workspace",
              width: 1512,
              height: 771,
              caption: "客服工作台：会话、消息和客户资料",
            }}
          />
        </div>
      </header>
      <div className={`public-width ${styles.body}`}>
        <PageDirectory tr={tr} items={features} />
        {features.map((feature, index) => (
          <section
            id={feature.id}
            className={`${styles.detail} ${index % 2 ? styles.reverse : ""}`}
            key={feature.id}
            aria-labelledby={`${feature.id}-title`}
          >
            <div className={styles.detailCopy}>
              <p className={styles.eyebrow}>{tr(feature.label)}</p>
              <h2 id={`${feature.id}-title`}>{tr(feature.title)}</h2>
              <p>{tr(feature.lead)}</p>
              <ul className={styles.checkList}>
                {feature.details.map((detail) => (
                  <li key={detail}>
                    <CheckOutlined aria-hidden /> <span>{tr(detail)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {index < 2 ? (
              <SetupFlow tr={tr} ai={index === 0} />
            ) : (
              <ProductImage
                tr={tr}
                item={
                  index === 2
                    ? {
                        image: "routing",
                        width: 1440,
                        height: 960,
                        caption: "业务分组和会话分配配置",
                      }
                    : { image: "reports", width: 1440, height: 960, caption: "按渠道查看服务统计" }
                }
              />
            )}
          </section>
        ))}
        <div className={styles.cta}>
          <div>
            <h2>{tr("从第一个咨询入口开始")}</h2>
            <p>{tr("基础在线客服免费，AI 按实际用量计费。")}</p>
          </div>
          <ProductActions tr={tr} href="/help" label="接入帮助" />
        </div>
      </div>
    </div>
  );
}

/** ProductSolutions 以可落地的业务示例连接访客入口、回复和人工跟进。 */
export function ProductSolutions({ tr }: { tr: Translator }) {
  const copy = productPageCopy.solutions;
  return (
    <div className={styles.page} data-public-page="solutions">
      <header className={styles.solutionHero}>
        <div className={`public-width ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{tr("使用场景")}</p>
            <h1>{tr(copy.headline)}</h1>
            <p className={styles.lead}>{tr(copy.lead)}</p>
            <ProductActions tr={tr} href="/features" label="查看产品功能" />
          </div>
          <div className={styles.templateStack}>
            <ProductImage tr={tr} priority item={scenarios[0]} />
            <Image
              className={styles.phone}
              src="/images/product/commerce-mobile.webp"
              alt=""
              width={375}
              height={885}
              sizes="180px"
            />
          </div>
        </div>
      </header>
      <div className={`public-width ${styles.body}`}>
        <PageDirectory tr={tr} items={scenarios} />
        {scenarios.map((scenario, index) => (
          <section
            id={scenario.id}
            className={`${styles.detail} ${index % 2 ? styles.reverse : ""}`}
            key={scenario.id}
            aria-labelledby={`${scenario.id}-title`}
          >
            <div className={styles.detailCopy}>
              <p className={styles.eyebrow}>{tr(scenario.label)}</p>
              <h2 id={`${scenario.id}-title`}>{tr(scenario.title)}</h2>
              <p>{tr(scenario.lead)}</p>
              <ol className={styles.scenarioSteps}>
                {scenario.steps.map((step) => (
                  <li key={step}>{tr(step)}</li>
                ))}
              </ol>
              <Link className={styles.inlineLink} href={`/features#${scenario.feature}`}>
                {tr("查看对应功能")} <ArrowRightOutlined aria-hidden />
              </Link>
            </div>
            {index === 0 ? <SetupFlow tr={tr} /> : <ProductImage tr={tr} item={scenario} />}
          </section>
        ))}
        <div className={styles.cta}>
          <div>
            <h2>{tr("从第一个咨询入口开始")}</h2>
            <p>{tr("基础在线客服免费，AI 按实际用量计费。")}</p>
          </div>
          <ProductActions tr={tr} href="/help" label="接入帮助" />
        </div>
      </div>
    </div>
  );
}
