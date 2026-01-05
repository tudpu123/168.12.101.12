// 全局变量
let currentUser = null;
let userBalance = 0;
let userNumbers = [];
let currentTab = 'sms';

// 防止重复操作的锁
let isGettingNumber = false;
let isGettingCode = {};

// 创建模拟用户数据
function createMockUserData() {
    // 生成模拟用户数据
    const mockUser = {
        username: 'testuser',
        password: 'testpass',
        balance: 1098,
        // 添加模拟的号码和验证码数据
        numbers: []
    };
    
    // 模拟已获取的号码
    const platforms = [
        { name: '微信', price: 18 },
        { name: '支付宝', price: 15 },
        { name: '抖音', price: 35 },
        { name: '小红书', price: 4.9 },
        { name: '快手', price: 6.2 }
    ];
    
    // 随机生成一些已获取的号码和验证码
    for (let i = 0; i < platforms.length; i++) {
        const platform = platforms[i];
        const number = generateRandomNumber();
        const hasCode = Math.random() > 0.3; // 70%概率有验证码
        
        // 随机验证码
        const code = generateRandomCode(platform.name);
        
        // 模拟消息
        const message = {
            id: Date.now() - Math.floor(Math.random() * 86400000), // 随机时间在过去一天内
            content: generateMessage(platform.name, code),
            time: new Date(Date.now() - Math.floor(Math.random() * 86400000)).toLocaleTimeString('zh-CN', { hour12: false }),
            code: code,
            timeTaken: Math.floor(Math.random() * 80) + 40 // 40-120秒
        };
        
        mockUser.numbers.push({
            id: Date.now() + i,
            number: number,
            platform: platform.name,
            price: platform.price,
            status: hasCode ? 'active' : 'inactive',
            timeTaken: Math.floor(Math.random() * 60) + 1, // 1-60秒
            messages: hasCode ? [message] : [],
            codeReceived: hasCode,
            canRefreshCode: !hasCode,
            codeDelay: hasCode ? Math.floor(Math.random() * 80) + 40 : null
        });
    }
    
    return mockUser;
}

// API配置
const API_CONFIG = {
    payment: {
        url: 'https://na.mazhifupay.com/submit.php',
        pid: '131517535',
        key: '6K1yVk6M16BK72Ms2ZB8wEyM020bZxK2',
        mockMode: false, // 关闭模拟支付模式
        debugMode: true
    },
    sms: {
        getNumber: '/api/sms/get-number',
        getMessages: '/api/sms/messages',
        releaseNumber: '/api/sms/release'
    }
};

// 软件平台配置
const PLATFORM_CONFIG = [
    { name: '微信', price: 18, icon: '微', class: 'wechat' },
    { name: '支付宝', price: 15, icon: '支', class: 'alipay' },
    { name: '抖音', price: 35, icon: '抖', class: 'douyin' },
    { name: 'QQ', price: 8, icon: 'Q', class: 'qq' },
    { name: '小红书', price: 4.9, icon: '小', class: 'xiaohongshu' },
    { name: '快手', price: 6.2, icon: '快', class: 'kuaishou' },
    { name: '陌陌', price: 7, icon: '陌', class: 'momo' },
    { name: '淘宝', price: 12, icon: '淘', class: 'taobao' },
    { name: '天猫', price: 10, icon: '天', class: 'tmall' },
    { name: '京东', price: 9, icon: '京', class: 'jd' },
    { name: '美团', price: 8, icon: '美', class: 'meituan' },
    { name: '滴滴', price: 6, icon: '滴', class: 'didi' },
    { name: '百度', price: 5, icon: '百', class: 'baidu' },
    { name: '新浪', price: 4, icon: '新', class: 'sina' },
    { name: '搜狐', price: 4, icon: '搜', class: 'sohu' },
    { name: '优酷', price: 5, icon: '优', class: 'youku' },
    { name: '爱奇艺', price: 6, icon: '爱', class: 'iqiyi' },
    { name: '腾讯', price: 8, icon: '腾', class: 'tencent' },
    { name: '其余专属软件', price: 0, icon: '管', class: 'admin', special: true }
];

// 初始化应用
document.addEventListener('DOMContentLoaded', async function() {
    // 处理Chrome扩展错误
    window.onerror = function(message, source, lineno, colno, error) {
        if (message.includes('can not use with devtools')) {
            return true; // 忽略Chrome扩展错误
        }
        return false;
    };
    
    initializeApp();
});

// 初始化应用
async function initializeApp() {
    // 检查是否有保存的登录状态
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            // 如果有保存的用户信息，直接显示仪表板
            showDashboard();
            await loadUserData();
        } catch (error) {
            console.error('解析保存的用户信息失败:', error);
            localStorage.removeItem('currentUser');
            // 如果没有保存的用户信息，初始化模拟用户
            initializeMockUser();
            showLogin();
        }
    } else {
        // 没有保存的用户信息，初始化模拟用户
        initializeMockUser();
        showLogin();
    }
    
    // 绑定事件监听器
    bindEventListeners();
}

// 初始化模拟用户数据
function initializeMockUser() {
    // 生成模拟用户数据
    const mockUser = createMockUserData();
    
    // 将模拟数据保存到localStorage
    localStorage.setItem('mockUser', JSON.stringify(mockUser));
    console.log('初始化模拟用户数据');
}

// 绑定事件监听器
function bindEventListeners() {
    // 登录表单
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // 退出按钮
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // 充值按钮
    const rechargeBtn = document.getElementById('rechargeBtn');
    if (rechargeBtn) {
        rechargeBtn.addEventListener('click', showPaymentModal);
    }
    
    // 获取号码按钮
    const getNumberBtn = document.getElementById('getNumberBtn');
    if (getNumberBtn) {
        getNumberBtn.addEventListener('click', getNewNumber);
    }
    
    // 导航菜单
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', handleNavigation);
    });
    
    // 支付模态框事件
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        const closeBtn = paymentModal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', hidePaymentModal);
        }
        
        // 充值选项
        const rechargeAmounts = document.querySelectorAll('.recharge-amount');
        rechargeAmounts.forEach(amount => {
            amount.addEventListener('click', selectRechargeAmount);
        });
        
        // 支付按钮
        const payBtn = document.getElementById('payBtn');
        if (payBtn) {
            payBtn.addEventListener('click', processPayment);
        }
        
        // 自定义金额输入
        const customAmount = document.getElementById('customAmount');
        if (customAmount) {
            customAmount.addEventListener('input', handleCustomAmount);
        }
        
        // 支付方式选择
        const paymentMethods = document.querySelectorAll('.payment-method');
        paymentMethods.forEach(method => {
            method.addEventListener('click', selectPaymentMethod);
        });
        
        // 点击模态框外部关闭
        paymentModal.addEventListener('click', function(e) {
            if (e.target === paymentModal) {
                hidePaymentModal();
            }
        });
    }
    
    // 软件平台选择模态框事件
    const platformModal = document.getElementById('platformModal');
    if (platformModal) {
        const closeBtn = platformModal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', hidePlatformModal);
        }
        
        // 点击模态框外部关闭
        platformModal.addEventListener('click', function(e) {
            if (e.target === platformModal) {
                hidePlatformModal();
            }
        });
    }
}

// 显示登录页面
function showLogin() {
    const loginPage = document.getElementById('loginPage');
    const dashboardPage = document.getElementById('dashboardPage');
    if (loginPage) loginPage.classList.add('active');
    if (dashboardPage) dashboardPage.classList.remove('active');
}

// 显示仪表板
function showDashboard() {
    const loginPage = document.getElementById('loginPage');
    const dashboardPage = document.getElementById('dashboardPage');
    if (loginPage) loginPage.classList.remove('active');
    if (dashboardPage) dashboardPage.classList.add('active');
    
    // 更新用户信息
    const userInfo = document.getElementById('userInfo');
    const settingsUsername = document.getElementById('settingsUsername');
    if (userInfo && currentUser) {
        userInfo.textContent = currentUser.username;
    }
    if (settingsUsername && currentUser) {
        settingsUsername.value = currentUser.username;
    }
}

// 处理登录
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        alert('请填写用户名和密码');
        return;
    }
    
    // 这里应该调用真实的登录API
    // 目前使用模拟登录
    try {
        const userData = await simulateLogin(username, password);
        if (userData) {
            currentUser = userData;
            localStorage.setItem('currentUser', JSON.stringify(userData));
            showDashboard();
            loadUserData();
        } else {
            alert('账号或密码不正确');
        }
    } catch (error) {
        console.error('登录错误:', error);
        alert('登录失败，请稍后重试');
    }
}

// 模拟登录 (实际使用时需要替换为真实的API调用)
async function simulateLogin(username, password) {
    return new Promise((resolve) => {
        setTimeout(() => {
            // 只允许特定账号登录
            // 账号1：admin/123456
            // 账号2：98123/98123
            // 演示账号：testuser/testpass
            if ((username === 'admin' && password === '123456') || 
                (username === '98123' && password === '98123') ||
                (username === 'testuser' && password === 'testpass')) {
                
                // 从localStorage获取保存的用户数据，如果没有则使用模拟用户数据
                let savedUserData = null;
                try {
                    savedUserData = JSON.parse(localStorage.getItem('currentUser'));
                } catch (e) {
                    console.error('无法解析保存的用户数据:', e);
                }
                
                // 如果是演示账号且没有保存的数据，使用模拟用户数据
                if (username === 'testuser' && !savedUserData) {
                    const mockUserData = localStorage.getItem('mockUser');
                    if (mockUserData) {
                        try {
                            savedUserData = JSON.parse(mockUserData);
                        } catch (e) {
                            console.error('无法解析模拟用户数据:', e);
                        }
                    }
                }
                
                // 如果有保存的用户数据，使用它；否则创建新的
                const userData = savedUserData ? savedUserData : {
                    username: username,
                    balance: 1098.00, // 初始余额为1098
                    numbers: [] // 初始无号码
                };
                
                console.log('登录成功，用户数据:', userData);
                resolve(userData);
            } else {
                resolve(null);
            }
        }, 1000);
    });
}

// 处理退出
function handleLogout() {
    if (confirm('确定要退出登录吗？')) {
        currentUser = null;
        localStorage.removeItem('currentUser');
        showLogin();
        
        // 清空表单
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    }
}

// 加载用户数据
async function loadUserData() {
    if (currentUser) {
        userBalance = currentUser.balance || 0;
        // 确保从localStorage中加载的号码数组是独立的数组对象，避免引用问题
        userNumbers = Array.isArray(currentUser.numbers) ? [...currentUser.numbers] : [];
        console.log(`加载用户数据，当前余额: ${userBalance}，号码数量: ${userNumbers.length}`);
        updateBalance();
        await renderNumbers();
        renderNumbersTable();
        renderOrdersTable();
    }
}

// 更新余额显示
function updateBalance() {
    const balanceElement = document.getElementById('balance');
    if (balanceElement) {
        balanceElement.textContent = `¥${userBalance.toFixed(2)}`;
    }
}

// 获取新号码（显示平台选择对话框）
async function getNewNumber() {
    // 显示平台选择对话框
    showPlatformModal();
}

// 选择平台后获取号码
// 显示获取号码状态
function showGettingNumberStatus(platformName) {
    const numbersGrid = document.getElementById('numbersGrid');
    if (!numbersGrid) return;
    
    // 检查是否已经存在该平台的获取状态卡片，避免重复
    const existingCard = document.querySelector(`.number-card.getting-status[data-platform="${platformName}"]`);
    if (existingCard) {
        console.log(`${platformName}的获取状态卡片已存在，跳过创建`);
        return;
    }
    
    // 创建新的获取状态卡片，每个获取操作创建一个独立的状态卡片
    const gettingCard = document.createElement('div');
    gettingCard.className = 'number-card getting-status';
    gettingCard.dataset.platform = platformName;
    gettingCard.dataset.uniqueId = Date.now(); // 添加唯一标识，防止重复
    gettingCard.innerHTML = `
        <div class="number-info">
            <div class="number">正在为${platformName}获取号码...</div>
            <div class="status getting">获取中</div>
        </div>
        <div class="sms-list">
            <div class="sms-item">
                <div class="sms-content">系统正在为您分配可用号码，请稍候...</div>
                <div class="sms-time">${new Date().toLocaleTimeString('zh-CN', { hour12: false })}</div>
            </div>
        </div>
        <div class="number-actions">
            <div class="loading-spinner"></div>
        </div>
    `;
    
    // 添加到numbersGrid开头，确保始终可见
    numbersGrid.insertBefore(gettingCard, numbersGrid.firstChild);
    
    // 确保显示获取状态的加载动画
    const spinner = gettingCard.querySelector('.loading-spinner');
    if (spinner) {
        spinner.style.display = 'block';
    }
    
    console.log(`创建获取状态卡片: ${platformName}`);
}

// 隐藏获取号码状态
function hideGettingNumberStatus(platformName) {
    // 只移除指定平台的获取状态卡片，保留其他平台的获取状态
    const targetCard = document.querySelector(`.number-card.getting-status[data-platform="${platformName}"]`);
    if (targetCard) {
        targetCard.remove();
        console.log(`移除获取状态卡片: ${platformName}`);
    }
}

// 显示成功消息
function showSuccessMessage(message) {
    // 创建成功提示
    const successDiv = document.createElement('div');
    successDiv.className = 'toast-message success';
    successDiv.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">✓</span>
            <span class="toast-text">${message}</span>
        </div>
    `;
    
    document.body.appendChild(successDiv);
    
    // 显示动画
    setTimeout(() => successDiv.classList.add('show'), 100);
    
    // 3秒后自动隐藏
    setTimeout(() => {
        successDiv.classList.remove('show');
        setTimeout(() => successDiv.remove(), 300);
    }, 3000);
}

// 显示错误消息
function showErrorMessage(message) {
    // 创建错误提示
    const errorDiv = document.createElement('div');
    errorDiv.className = 'toast-message error';
    errorDiv.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">✗</span>
            <span class="toast-text">${message}</span>
        </div>
    `;
    
    document.body.appendChild(errorDiv);
    
    // 显示动画
    setTimeout(() => errorDiv.classList.add('show'), 100);
    
    // 3秒后自动隐藏
    setTimeout(() => {
        errorDiv.classList.remove('show');
        setTimeout(() => errorDiv.remove(), 300);
    }, 3000);
}

// 模拟获取号码（1-60秒）
async function simulateGetNumber(platform) {
    return new Promise((resolve, reject) => {
        // 记录开始时间，用于计算获取耗时
        const startTime = Date.now();
        
        // 生成随机延迟时间（1-60秒）
        const delay = generateNumberDelay();
        console.log(`将为${platform.name}生成随机号码，延迟${delay/1000}秒后获取完成`);
        
        setTimeout(() => {
            // 模拟获取失败的概率（20%）
            const isSuccess = Math.random() > 0.2;
            
            if (!isSuccess) {
                // 获取失败
                const number = generateRandomNumber();
                
                // 计算获取耗时
                const endTime = Date.now();
                const timeTaken = Math.round((endTime - startTime) / 1000); // 转换为秒
                
                // 返回一个失效的号码对象
                const failedNumber = {
                    id: Date.now(),
                    number: number,
                    platform: platform.name,
                    price: platform.price,
                    status: 'failed', // 标记为失效状态
                    timeTaken: timeTaken, // 添加获取耗时
                    messages: [{ // 添加失败消息
                        id: Date.now(),
                        content: `获取${platform.name}验证码失败`,
                        time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
                        isError: true // 标记为错误消息
                    }],
                    codeReceived: false, // 标记验证码未获取
                    canRefreshCode: false, // 不允许刷新验证码
                    codeDelay: null, // 验证码获取延迟时间
                    autoCodeRequested: false // 标记是否已经请求自动获取验证码
                };
                
                // 拒绝并返回失效号码信息
                const error = new Error(`获取${platform.name}号码失败`);
                error.failedNumber = failedNumber; // 将失效号码信息添加到错误对象
                console.error(error.message);
                reject(error);
                return;
            }
            
            const number = generateRandomNumber();
            
            // 计算获取耗时
            const endTime = Date.now();
            const timeTaken = Math.round((endTime - startTime) / 1000); // 转换为秒
            
            resolve({
                id: Date.now(),
                number: number,
                platform: platform.name,
                price: platform.price,
                status: 'active',
                timeTaken: timeTaken, // 添加获取耗时
                messages: [], // 初始为空，验证码单独获取
                codeReceived: false, // 标记验证码未获取
                canRefreshCode: true, // 允许获取验证码
                codeDelay: null, // 验证码获取延迟时间
                autoCodeRequested: false // 标记是否已经请求自动获取验证码
            });
        }, delay);
    });
}

// 模拟获取验证码（40秒-2分钟）
async function simulateGetCode(number) {
    return new Promise((resolve, reject) => {
        // 记录开始时间
        const startTime = Date.now();
        
        // 生成验证码延迟时间（40秒-120秒）
        const delay = generateCodeDelay();
        console.log(`将为${number.platform}的号码${number.number}获取验证码，延迟${delay/1000}秒`);
        
        // 模拟多个获取验证码请求，增加变化
        setTimeout(() => {
            // 模拟获取失败的概率（20%）
            const isSuccess = Math.random() > 0.2;
            
            if (!isSuccess) {
                // 计算获取耗时
                const endTime = Date.now();
                const timeTaken = Math.round((endTime - startTime) / 1000); // 转换为秒
                
                // 返回一个失效的验证码对象
                const failedCode = {
                    id: Date.now(),
                    number: number.number,
                    platform: number.platform,
                    price: number.price,
                    status: 'failed', // 标记为失效状态
                    timeTaken: timeTaken, // 添加获取耗时
                    messages: [{ // 添加失败消息
                        id: Date.now(),
                        content: `获取${number.platform}验证码失败`,
                        time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
                        isError: true // 标记为错误消息
                    }],
                    codeReceived: false, // 标记验证码未获取
                    canRefreshCode: false, // 不允许刷新验证码
                    codeDelay: null, // 验证码获取延迟时间
                    autoCodeRequested: number.autoCodeRequested || false // 保持原有的autoCodeRequested状态
                };
                
                // 拒绝并返回失效验证码信息
                const error = new Error(`获取${number.platform}验证码失败`);
                error.failedCode = failedCode; // 将失效验证码信息添加到错误对象
                console.error(error.message);
                reject(error);
                return;
            }
            
            // 添加一个随机延迟，避免所有验证码同时获取，增加平台的随机性
            const additionalDelay = Math.random() * 2000 + Math.random() * 3000; // 2-5秒的随机延迟
            setTimeout(() => {
                const code = generateRandomCode(number.platform);
                
                // 计算获取耗时
                const endTime = Date.now();
                const timeTaken = Math.round((endTime - startTime) / 1000); // 转换为秒
                
                const message = {
                    id: Date.now(),
                    content: generateMessage(number.platform, code),
                    time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
                    code: code,
                    timeTaken: timeTaken // 验证码获取耗时
                };
                
                resolve({
                    message: message,
                    timeTaken: timeTaken,
                    codeDelay: delay / 1000 // 转换为秒
                });
            }, additionalDelay);
        }, delay);
    });
}

// 生成消息内容
function generateMessage(platformName, code) {
    // 为每个平台生成多个不同格式的验证码消息
    const messages = {
        '微信': [
            `您的微信验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于微信登录验证`,
            `微信登录验证码：${code}，5分钟内有效`
        ],
        '支付宝': [
            `您的支付宝验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于支付宝登录验证`,
            `支付宝登录验证码：${code}，5分钟内有效`
        ],
        '抖音': [
            `您的抖音验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于抖音登录验证`,
            `抖音登录验证码：${code}，5分钟内有效`
        ],
        'QQ': [
            `您的QQ验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于QQ登录验证`,
            `QQ登录验证码：${code}，5分钟内有效`
        ],
        '小红书': [
            `您的小红书验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于小红书登录验证`,
            `小红书登录验证码：${code}，5分钟内有效`
        ],
        '快手': [
            `您的快手验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于快手登录验证`,
            `快手登录验证码：${code}，5分钟内有效`
        ],
        '陌陌': [
            `您的陌陌验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于陌陌登录验证`,
            `陌陌登录验证码：${code}，5分钟内有效`
        ],
        '淘宝': [
            `您的淘宝验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于淘宝登录验证`,
            `淘宝登录验证码：${code}，5分钟内有效`
        ],
        '天猫': [
            `您的天猫验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于天猫登录验证`,
            `天猫登录验证码：${code}，5分钟内有效`
        ],
        '京东': [
            `您的京东验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于京东登录验证`,
            `京东登录验证码：${code}，5分钟内有效`
        ],
        '美团': [
            `您的美团验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于美团登录验证`,
            `美团登录验证码：${code}，5分钟内有效`
        ],
        '滴滴': [
            `您的滴滴验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于滴滴登录验证`,
            `滴滴登录验证码：${code}，5分钟内有效`
        ],
        '百度': [
            `您的百度验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于百度登录验证`,
            `百度登录验证码：${code}，5分钟内有效`
        ],
        '新浪': [
            `您的新浪验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于新浪登录验证`,
            `新浪登录验证码：${code}，5分钟内有效`
        ],
        '搜狐': [
            `您的搜狐验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于搜狐登录验证`,
            `搜狐登录验证码：${code}，5分钟内有效`
        ],
        '优酷': [
            `您的优酷验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于优酷登录验证`,
            `优酷登录验证码：${code}，5分钟内有效`
        ],
        '爱奇艺': [
            `您的爱奇艺验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于爱奇艺登录验证`,
            `爱奇艺登录验证码：${code}，5分钟内有效`
        ],
        '腾讯': [
            `您的腾讯验证码是：${code}，请勿泄露`,
            `验证码 ${code}，用于腾讯登录验证`,
            `腾讯登录验证码：${code}，5分钟内有效`
        ]
    };
    
    // 从平台对应的消息数组中随机选择一个
    const platformMessages = messages[platformName];
    if (platformMessages && platformMessages.length > 0) {
        const randomIndex = Math.floor(Math.random() * platformMessages.length);
        return platformMessages[randomIndex];
    }
    
    return `您的验证码是：${code}，请勿泄露`;
}

// 生成随机验证码
function generateRandomCode(platformName) {
    if (platformName === '抖音') {
        // 抖音4位数验证码
        return Math.floor(Math.random() * 9000 + 1000);
    } else {
        // 其他平台6位数验证码
        return Math.floor(Math.random() * 900000 + 100000);
    }
}

// 生成获取号码延迟时间（1-60秒）
function generateNumberDelay() {
    // 1秒到60秒
    return Math.floor(Math.random() * (60 - 1 + 1) + 1) * 1000; // 转换为毫秒
}

// 生成获取验证码延迟时间（40秒-2分钟）
function generateCodeDelay() {
    // 40秒到120秒（2分钟）
    return Math.floor(Math.random() * (120 - 40 + 1) + 40) * 1000; // 转换为毫秒
}

// 生成随机延迟时间（备用函数）
function generateRandomDelay() {
    // 40秒到180秒（3分钟）
    return Math.floor(Math.random() * (180 - 40 + 1) + 40) * 1000; // 转换为毫秒
}

// 生成随机手机号码（13、18、19、15开头）
function generateRandomNumber() {
    const prefixes = ['138', '139', '180', '181', '182', '183', '184', '185', '186', '187', '188', '189', '150', '151', '152', '153', '155', '156', '157', '158', '159'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    // 生成后8位数字
    const suffix = Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
    return prefix + suffix;
}

// 渲染号码列表
async function renderNumbers() {
    const numbersGrid = document.getElementById('numbersGrid');
    if (!numbersGrid) return;
    
    // 调试信息
    console.log(`渲染号码列表，当前有 ${userNumbers.length} 个号码`);
    
    // 保存所有真正正在获取的号码状态卡片
    const existingGettingStatusCards = numbersGrid.querySelectorAll('.number-card.getting-status');
    
    // 备份获取状态卡片，但只保留那些平台还没有对应成功号码的
    const gettingStatusCardsData = [];
    existingGettingStatusCards.forEach(card => {
        const platformName = card.dataset.platform;
        // 检查该平台是否已经有成功的号码
        const hasSuccessfulNumber = userNumbers.some(number => 
            number.platform === platformName && number.status === 'active'
        );
        
        // 如果该平台还没有成功的号码，才保留获取状态
        if (!hasSuccessfulNumber) {
            gettingStatusCardsData.push({
                platform: platformName,
                html: card.outerHTML
            });
        } else {
            // 如果该平台已经有成功号码，移除对应的获取状态卡片
            console.log(`移除${platformName}的获取状态卡片，因为已有成功号码`);
            card.remove();
        }
    });
    
    if (userNumbers.length === 0) {
        // 如果没有号码但有获取状态，保留获取状态
        if (gettingStatusCardsData.length > 0) {
            // 只更新没有号码时的提示
            const existingNumbers = numbersGrid.querySelectorAll('.number-card:not(.getting-status)');
            existingNumbers.forEach(card => card.remove());
            
            // 如果没有其他号码，添加默认提示
            if (!numbersGrid.querySelector('.number-card:not(.getting-status)')) {
                const noNumberCard = document.createElement('div');
                noNumberCard.className = 'number-card';
                noNumberCard.innerHTML = `
                    <div class="number-info">
                        <div class="number">暂无号码</div>
                        <div class="status inactive">未获取</div>
                    </div>
                    <div class="sms-list">
                        <div class="sms-item">
                            <div class="sms-content">点击"获取新号码"开始使用服务</div>
                        </div>
                    </div>
                    <div class="number-actions">
                        <button class="action-btn" onclick="getNewNumber()">获取号码</button>
                    </div>
                `;
                
                // 查找第一个获取状态卡片的位置
                const firstGettingStatusCard = numbersGrid.querySelector('.number-card.getting-status');
                if (firstGettingStatusCard) {
                    numbersGrid.insertBefore(noNumberCard, firstGettingStatusCard);
                } else {
                    numbersGrid.appendChild(noNumberCard);
                }
            }
        } else {
            // 如果没有任何卡片，添加默认提示
            numbersGrid.innerHTML = `
                <div class="number-card">
                    <div class="number-info">
                        <div class="number">暂无号码</div>
                        <div class="status inactive">未获取</div>
                    </div>
                    <div class="sms-list">
                        <div class="sms-item">
                            <div class="sms-content">点击"获取新号码"开始使用服务</div>
                        </div>
                    </div>
                    <div class="number-actions">
                        <button class="action-btn" onclick="getNewNumber()">获取号码</button>
                    </div>
                </div>
            `;
        }
        return;
    }
    
    // 移除所有现有号码卡片，但保留获取状态卡片
    const existingNumbers = numbersGrid.querySelectorAll('.number-card:not(.getting-status)');
    existingNumbers.forEach(card => card.remove());
    
    // 添加所有用户号码
    userNumbers.forEach(number => {
        const numberCard = document.createElement('div');
        numberCard.className = 'number-card';
        numberCard.dataset.numberId = number.id;
        
        numberCard.innerHTML = `
            <div class="number-info">
                <div class="number">${number.number}</div>
                <div class="platform-badge ${number.platform.toLowerCase()}">${number.platform}</div>
                <div class="status ${number.status}">${number.status === 'active' ? '活跃' : '未激活'}</div>
            </div>
            ${number.timeTaken ? `<div class="number-time">获取时间: ${number.timeTaken}秒</div>` : ''}
            <div class="sms-list">
                ${number.messages.length > 0 ? 
                    number.messages.map(msg => `
                        <div class="sms-item">
                            <div class="sms-content">${msg.content}</div>
                            <div class="sms-time">${msg.time}</div>
                        </div>
                    `).join('') :
                    '<div class="sms-item"><div class="sms-content">暂无短信</div></div>'
                }
            </div>
            <div class="number-actions">
                ${number.codeReceived ? 
                    '<button class="action-btn code-received" disabled>验证码已获取</button>' :
                    `<button class="action-btn code-pending" disabled>等待获取验证码...</button>`
                }
                <button class="action-btn release" onclick="releaseNumber(${number.id})">释放</button>
            </div>
        `;
        
        // 将号码卡片添加到获取状态卡片之前
        numbersGrid.appendChild(numberCard);
    });
    
    // 在最后重新添加所有获取状态卡片
    gettingStatusCardsData.forEach(cardData => {
        const cardElement = document.createElement('div');
        cardElement.innerHTML = cardData.html;
        numbersGrid.appendChild(cardElement.firstElementChild);
    });
    
    console.log('号码列表渲染完成');
}



// 释放号码
async function releaseNumber(numberId) {
    if (confirm('确定要释放这个号码吗？')) {
        userNumbers = userNumbers.filter(n => n.id !== numberId);
        
        // 更新当前用户对象中的号码列表
        if (currentUser) {
            currentUser.numbers = userNumbers;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        
        await renderNumbers();
        renderNumbersTable();
        alert('号码已释放');
    }
}

// 获取验证码功能
async function getCodeForNumber(numberId, force = false) {
    // 找到对应的号码
    const numberIndex = userNumbers.findIndex(n => n.id === numberId);
    if (numberIndex === -1) {
        showErrorMessage('未找到该号码');
        return;
    }
    
    const number = userNumbers[numberIndex];
    
    // 检查是否已经获取过验证码（除非强制获取）
    if (!force && number.codeReceived) {
        showErrorMessage('验证码已获取，无法重复获取');
        return;
    }
    
    // 如果不是强制获取，则检查余额
    if (!force && userBalance < number.price) {
        showErrorMessage('余额不足，请先充值');
        return;
    }
    
    // 显示获取验证码状态
    showGettingCodeStatus(numberId);
    
    try {
        // 调用验证码获取函数
        const result = await simulateGetCode(number);
        
        // 更新号码对象，添加验证码信息
        userNumbers[numberIndex].messages.push(result.message);
        userNumbers[numberIndex].codeReceived = true;
        userNumbers[numberIndex].codeDelay = result.codeDelay;
        
        // 只有非强制获取时才扣费（手动获取验证码才扣费）
        if (!force) {
            userBalance -= number.price;
            updateBalance();
        }
        
        // 更新当前用户对象
        if (currentUser) {
            currentUser.balance = userBalance;
            currentUser.numbers = userNumbers;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        
        // 重新渲染号码列表
        await renderNumbers();
        
        // 显示成功消息
        showSuccessMessage(`验证码获取成功，耗时${result.timeTaken}秒`);
        
    } catch (error) {
        console.error('获取验证码失败:', error);
        
        // 检查是否有失效验证码信息
        if (error.failedCode) {
            // 更新号码对象，添加失效验证码信息
            userNumbers[numberIndex].messages.push(error.failedCode.messages[0]);
            userNumbers[numberIndex].status = 'failed'; // 标记为失效状态
            userNumbers[numberIndex].canRefreshCode = false; // 不允许刷新验证码
            
            // 将费用退还给用户
            userBalance += number.price;
            updateBalance();
            
            // 更新当前用户对象
            if (currentUser) {
                currentUser.balance = userBalance;
                currentUser.numbers = userNumbers;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            }
            
            // 重新渲染号码列表
            renderNumbers();
            
            // 显示失败提示
            showErrorMessage(`获取验证码失败，费用已退还`);
        } else {
            // 没有失效验证码信息的常规错误处理
            showErrorMessage('获取验证码失败，请重试');
        }
    } finally {
        // 隐藏获取验证码状态
        hideGettingCodeStatus(numberId);
    }
}

// 显示获取验证码状态
function showGettingCodeStatus(numberId) {
    const numberCard = document.querySelector(`[data-number-id="${numberId}"]`);
    if (!numberCard) return;
    
    // 更新按钮状态
    const codeBtn = numberCard.querySelector('.code-pending');
    if (codeBtn) {
        codeBtn.textContent = '正在获取验证码...';
        codeBtn.disabled = true;
        codeBtn.classList.add('getting');
    }
    
    // 添加获取验证码的加载指示器
    const actionsContainer = numberCard.querySelector('.number-actions');
    if (actionsContainer) {
        const loadingIndicator = document.createElement('div');
        loadingIndicator.className = 'code-loading';
        loadingIndicator.innerHTML = '<div class="spinner"></div><span>正在获取验证码...</span>';
        actionsContainer.appendChild(loadingIndicator);
    }
}

// 隐藏获取验证码状态
function hideGettingCodeStatus(numberId) {
    const numberCard = document.querySelector(`[data-number-id="${numberId}"]`);
    if (!numberCard) return;
    
    // 更新按钮状态
    const codeBtn = numberCard.querySelector('.code-pending');
    if (codeBtn) {
        codeBtn.textContent = '等待获取验证码...';
        codeBtn.disabled = true;
        codeBtn.classList.remove('getting');
    }
    
    // 移除加载指示器
    const loadingIndicator = numberCard.querySelector('.code-loading');
    if (loadingIndicator) {
        loadingIndicator.remove();
    }
}

// 渲染号码管理表格
function renderNumbersTable() {
    const tbody = document.getElementById('numbersTableBody');
    if (!tbody) return;
    
    if (userNumbers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: #999;">暂无数据</td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = userNumbers.map(number => `
        <tr>
            <td>${number.number}</td>
            <td><span class="status ${number.status}">${number.status === 'active' ? '活跃' : '未激活'}</span></td>
            <td>${number.messages.length > 0 ? 
                `${number.messages[0].time} ${number.messages[0].content}` : 
                '暂无短信'
            }</td>
            <td>
                <button class="action-btn" onclick="viewNumber(${number.id})">查看</button>
                <button class="action-btn release" onclick="releaseNumber(${number.id})">释放</button>
            </td>
        </tr>
    `).join('');
}

// 查看号码详情
function viewNumber(numberId) {
    const number = userNumbers.find(n => n.id === numberId);
    if (number) {
        alert(`号码：${number.number}\n状态：${number.status}\n短信数量：${number.messages.length}`);
    }
}

// 渲染订单表格
function renderOrdersTable() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;
    
    // 清空订单记录
    tbody.innerHTML = '';
}

// 处理导航
function handleNavigation(e) {
    e.preventDefault();
    
    // 移除所有活动状态
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 添加当前活动状态
    e.target.classList.add('active');
    
    // 切换标签内容
    const tab = e.target.dataset.tab;
    switchTab(tab);
}

// 切换标签
function switchTab(tabName) {
    console.log('切换到标签:', tabName);
    currentTab = tabName;
    
    // 隐藏所有标签内容
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // 显示当前标签内容
    const currentTabElement = document.getElementById(`${tabName}Tab`);
    if (currentTabElement) {
        currentTabElement.classList.add('active');
        console.log('标签内容已显示:', currentTabElement.id);
    } else {
        console.error('未找到标签内容元素:', `${tabName}Tab`);
    }
}

// 更新导航状态
function updateNavigation(tabName) {
    console.log('更新导航状态到:', tabName);
    
    // 移除所有导航项的活动状态
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 找到对应的导航项并激活
    const navItem = document.querySelector(`[data-tab="${tabName}"]`);
    if (navItem) {
        navItem.classList.add('active');
        console.log('导航项已激活:', navItem.textContent);
    } else {
        console.error('未找到导航项:', tabName);
    }
}

// 显示支付模态框
function showPaymentModal() {
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        paymentModal.classList.add('active');
    }
}

// 显示软件平台选择模态框
function showPlatformModal() {
    const platformModal = document.getElementById('platformModal');
    if (platformModal) {
        platformModal.classList.add('active');
        renderPlatformOptions();
    }
}

// 隐藏软件平台选择模态框
function hidePlatformModal() {
    const platformModal = document.getElementById('platformModal');
    if (platformModal) {
        platformModal.classList.remove('active');
    }
}

// 渲染软件平台选项
function renderPlatformOptions() {
    const platformGrid = document.getElementById('platformGrid');
    if (!platformGrid) return;
    
    platformGrid.innerHTML = '';
    
    PLATFORM_CONFIG.forEach((platform, index) => {
        const option = document.createElement('div');
        option.className = `platform-option ${platform.special ? 'platform-admin' : ''}`;
        option.dataset.platform = platform.name;
        option.dataset.price = platform.price;
        
        // 根据是否特殊选项渲染不同的HTML结构
        let optionHTML = `
            <div class="platform-icon ${platform.class}">${platform.icon}</div>
            <div class="platform-name">${platform.name}</div>
            <div class="platform-price">¥${platform.price}</div>
        `;
        
        option.innerHTML = optionHTML;
        
        option.addEventListener('click', () => selectPlatform(platform));
        platformGrid.appendChild(option);
    });
}

// 选择软件平台
async function selectPlatform(platform) {
    console.log('选择了平台:', platform.name);
    
    // 关闭对话框
    hidePlatformModal();
    
    // 检查是否是其余专属软件
    if (platform.special) {
        // 显示联系管理员提示
        showErrorMessage('请联系管理员开通通道');
        return;
    }
    
    // 检查余额
    if (userBalance < platform.price) {
        alert(`余额不足，需要 ¥${platform.price}，当前余额 ¥${userBalance.toFixed(2)}`);
        showPaymentModal();
        return;
    }
    
    // 显示确认对话框
    if (confirm(`您确定要获取${platform.name}的号码吗？费用：¥${platform.price}`)) {
        console.log('用户确认获取号码');
        
        // 移除获取中锁，允许用户获取多个平台的号码
        // isGettingNumber = true;
        
        // 显示获取中状态
        showGettingNumberStatus(platform.name);
        
        // 获取号码（带随机延迟）
        try {
            console.log('开始获取号码...');
            const newNumber = await simulateGetNumber(platform);
            console.log('获取到号码:', newNumber);
            
            // 添加到用户号码列表 - 叠加模式，不覆盖已有号码
            userNumbers.unshift(newNumber);
            console.log(`成功获取新号码，当前用户号码数量: ${userNumbers.length}`);
            
            // 更新余额
            userBalance -= platform.price;
            updateBalance();
            
            // 更新当前用户对象中的号码列表
            if (currentUser) {
                currentUser.balance = userBalance;
                // 创建一个新的数组引用，避免直接赋值导致的问题
                currentUser.numbers = [...userNumbers];
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            }
            
            // 先隐藏获取中状态，再重新渲染视图
            hideGettingNumberStatus(platform.name);
            
            // 重新渲染视图
            await renderNumbers();
            renderNumbersTable();
            
            // 确保切换到信息接收页面
            console.log('切换到SMS标签页');
            switchTab('sms');
            
            // 强制更新导航状态
            updateNavigation('sms');
            
            // 显示成功提示
            showSuccessMessage(`成功获取${platform.name}号码：${newNumber.number}`);
            
            // 添加等待时间，等待用户查看
            setTimeout(() => {
                // 释放获取号码锁
                isGettingNumber = false;
                
                // 显示成功提示和自动获取验证码
                showSuccessMessage(`成功获取${platform.name}号码，验证码获取中...`);
                
                // 自动获取验证码
                console.log('自动开始获取验证码...');
                
                // 为新号码自动获取验证码（强制模式，不检查余额）
                try {
                    // 从userNumbers数组中找到对应的号码对象并设置autoCodeRequested
                    const numberInArray = userNumbers.find(n => n.number === newNumber.number && n.platform === newNumber.platform);
                    if (numberInArray) {
                        numberInArray.autoCodeRequested = true;
                        
                        // 强制获取验证码，不检查余额
                        getCodeForNumber(numberInArray.id, true).catch(error => {
                            console.error('自动获取验证码失败:', error);
                            showErrorMessage('自动获取验证码失败，请稍后重试');
                        });
                    } else {
                        console.error('找不到对应的号码对象进行自动获取验证码');
                        showErrorMessage('自动获取验证码失败，请稍后重试');
                    }
                } catch (error) {
                    console.error('自动获取验证码错误:', error);
                    showErrorMessage('自动获取验证码错误，请稍后重试');
                }
            }, 1000); // 等待1秒后提示用户并开始获取验证码
            
        } catch (error) {
            console.error('获取号码失败:', error);
            hideGettingNumberStatus(platform.name);
            
            // 检查是否有失效号码信息
            if (error.failedNumber) {
                // 添加失效号码到用户号码列表
                userNumbers.unshift(error.failedNumber);
                console.log(`添加失效号码，当前用户号码数量: ${userNumbers.length}`);
                
                // 将费用退还给用户
                userBalance += platform.price;
                updateBalance();
                
                // 更新当前用户对象
                if (currentUser) {
                    currentUser.balance = userBalance;
                    currentUser.numbers = userNumbers;
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                }
                
                // 重新渲染视图
                renderNumbers();
                renderNumbersTable();
                
                // 显示失败提示
                showErrorMessage(`获取${platform.name}号码失败，费用已退还`);
            } else {
                // 没有失效号码信息的常规错误处理
                showErrorMessage('获取号码失败，请重试');
            }
        }
    }
}

// 隐藏支付模态框
function hidePaymentModal() {
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        paymentModal.classList.remove('active');
    }
    // 清除选择状态
    document.querySelectorAll('.recharge-amount').forEach(amount => {
        amount.classList.remove('selected');
    });
    const customAmount = document.getElementById('customAmount');
    if (customAmount) {
        customAmount.value = '';
    }
}

// 选择充值金额
function selectRechargeAmount(e) {
    // 移除其他选择状态
    document.querySelectorAll('.recharge-amount').forEach(amount => {
        amount.classList.remove('selected');
    });
    
    // 添加当前选择状态
    e.target.classList.add('selected');
    
    // 清除自定义金额
    const customAmount = document.getElementById('customAmount');
    if (customAmount) {
        customAmount.value = '';
    }
}

// 处理自定义金额输入
function handleCustomAmount(e) {
    const value = e.target.value;
    if (value) {
        // 移除预选金额的选择状态
        document.querySelectorAll('.recharge-amount').forEach(amount => {
            amount.classList.remove('selected');
        });
    }
}

// 处理支付
async function processPayment() {
    let amount = 0;
    
    // 获取选择的充值金额
    const selectedAmount = document.querySelector('.recharge-amount.selected');
    const customAmount = document.getElementById('customAmount');
    
    if (selectedAmount) {
        amount = parseFloat(selectedAmount.dataset.amount);
    } else if (customAmount && customAmount.value) {
        amount = parseFloat(customAmount.value);
    } else {
        alert('请选择或输入充值金额');
        return;
    }
    
    if (amount < 100) {
        alert('充值金额必须大于或等于100元');
        return;
    }
    
    const payBtn = document.getElementById('payBtn');
    if (payBtn) {
        payBtn.disabled = true;
        payBtn.textContent = '正在跳转支付...';
    }
    
    try {
        // 跳转到第三方支付页面
        await redirectToPayment(amount);
    } catch (error) {
        console.error('支付跳转错误:', error);
        alert('支付跳转失败，请稍后重试');
        if (payBtn) {
            payBtn.disabled = false;
            payBtn.textContent = '立即支付';
        }
    }
}

// 选择支付方式
function selectPaymentMethod(e) {
    // 移除其他支付方式的选择状态
    const paymentMethods = document.querySelectorAll('.payment-method');
    paymentMethods.forEach(method => {
        method.classList.remove('selected');
    });
    
    // 添加当前支付方式的选择状态
    e.currentTarget.classList.add('selected');
}

// 处理支付
async function processPayment() {
    let amount = 0;
    
    // 获取选择的充值金额
    const selectedAmount = document.querySelector('.recharge-amount.selected');
    const customAmount = document.getElementById('customAmount');
    
    if (selectedAmount) {
        amount = parseFloat(selectedAmount.dataset.amount);
    } else if (customAmount && customAmount.value) {
        amount = parseFloat(customAmount.value);
    } else {
        alert('请选择或输入充值金额');
        return;
    }
    
    if (amount <= 0) {
        alert('充值金额必须大于0');
        return;
    }
    
    // 获取选择的支付方式
    const selectedMethod = document.querySelector('.payment-method.selected');
    if (!selectedMethod) {
        alert('请选择支付方式');
        return;
    }
    
    const paymentType = selectedMethod.dataset.method;
    const payBtn = document.getElementById('payBtn');
    if (payBtn) {
        payBtn.disabled = true;
        payBtn.textContent = '正在跳转支付...';
    }
    
    try {
        // 跳转到第三方支付页面
        await redirectToPayment(amount, paymentType);
        // 支付成功后重置按钮状态
        setTimeout(() => {
            if (payBtn) {
                payBtn.disabled = false;
                payBtn.textContent = '立即支付';
            }
            hidePaymentModal();
        }, 2000);
    } catch (error) {
        console.error('支付跳转错误:', error);
        alert('支付跳转失败，请稍后重试');
        if (payBtn) {
            payBtn.disabled = false;
            payBtn.textContent = '立即支付';
        }
    }
}

// 跳转到第三方支付页面
async function redirectToPayment(amount, paymentType = 'alipay') {
    try {
        console.log('开始跳转到第三方支付，金额：', amount, '支付方式：', paymentType);
        
        // 生成订单信息
        const orderId = 'ORD' + Date.now();
        
        // 检查是否为USDT支付
        if (paymentType === 'usdt') {
            return await handleUsdtPayment(amount, orderId);
        }
        
        // 支付参数 - 符合第三方支付接口要求
        const paymentData = {
            pid: API_CONFIG.payment.pid,
            type: paymentType,
            out_trade_no: orderId,
            notify_url: window.location.origin + '/notify.html',
            return_url: window.location.origin + '/return.html?amount=' + amount,
            amount: parseFloat(amount).toFixed(2), // 确保金额格式为2位小数
            param: currentUser ? currentUser.username : '',
            client_ip: getClientIP(),
            device: 'pc',
            extra: '',
            mark: '用户充值',
            name: '账户充值'
        };
        
        // 验证必要参数
        if (!paymentData.pid || !paymentData.type || !paymentData.amount || parseFloat(paymentData.amount) <= 0) {
            throw new Error('支付参数验证失败：必要参数缺失或无效');
        }
        
        // 生成签名
        paymentData.sign = generateSign(paymentData);
        paymentData.sign_type = 'MD5';
        
        console.log('支付参数：', paymentData);
        
        // 使用简化的表单提交
        createPaymentForm(paymentData);
        
    } catch (error) {
        console.error('支付处理错误:', error);
        alert('支付初始化失败，请稍后重试');
        // 重置支付按钮
        resetPaymentButtonState();
    }
}

// 创建支付表单
function createPaymentForm(paymentData) {
    console.log('创建支付表单，API地址：', API_CONFIG.payment.url);
    console.log('支付参数：', paymentData);
    
    // 显示自定义确认对话框
    showPaymentConfirmation(paymentData);
}

// 显示支付确认对话框
function showPaymentConfirmation(paymentData) {
    // 创建模态框
    const modal = document.createElement('div');
    modal.className = 'payment-confirmation-modal';
    
    // 保存支付数据到全局变量，避免JSON序列化问题
    window.pendingPaymentData = paymentData;
    
    modal.innerHTML = `
        <div class="payment-confirmation-content">
            <div class="payment-confirmation-header">
                <h3>确认支付信息</h3>
                <button class="close-btn" onclick="closePaymentConfirmation()">&times;</button>
            </div>
            <div class="payment-confirmation-body">
                <div class="payment-info">
                    <div class="payment-detail">
                        <label>支付金额：</label>
                        <span class="amount">¥${paymentData.amount}</span>
                    </div>
                    <div class="payment-detail">
                        <label>订单号：</label>
                        <span class="order-no">${paymentData.out_trade_no}</span>
                    </div>
                    <div class="payment-detail">
                        <label>支付方式：</label>
                        <span class="payment-type">${getPaymentTypeName(paymentData.type)}</span>
                    </div>
                    <div class="payment-detail">
                        <label>商户ID：</label>
                        <span class="merchant-id">****</span>
                    </div>
                </div>
                <div class="payment-notice">
                    <p>请确认以上信息无误后，点击"确认支付"跳转到第三方支付页面</p>
                </div>
            </div>
            <div class="payment-confirmation-footer">
                <button class="cancel-btn" onclick="closePaymentConfirmation()">取消</button>
                <button class="confirm-btn" onclick="confirmPayment()">确认支付</button>
            </div>
        </div>
    `;
    
    // 添加样式
    const style = document.createElement('style');
    style.textContent = `.payment-confirmation-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        }
        
        .payment-confirmation-content {
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            max-width: 500px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
        }
        
        .payment-confirmation-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 20px;
            border-bottom: 1px solid #eee;
        }
        
        .payment-confirmation-header h3 {
            margin: 0;
            color: #333;
        }
        
        .close-btn {
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: #999;
        }
        
        .payment-confirmation-body {
            padding: 20px;
        }
        
        .payment-detail {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
            padding: 10px;
            background: #f8f9fa;
            border-radius: 4px;
        }
        
        .payment-detail label {
            font-weight: 500;
            color: #666;
        }
        
        .payment-detail .amount {
            font-weight: bold;
            color: #e74c3c;
            font-size: 18px;
        }
        
        .payment-notice {
            background: #e8f4fd;
            padding: 15px;
            border-radius: 4px;
            border-left: 4px solid #3498db;
            margin-top: 20px;
        }
        
        .payment-notice p {
            margin: 0;
            color: #666;
            font-size: 14px;
        }
        
        .payment-confirmation-footer {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            padding: 20px;
            border-top: 1px solid #eee;
        }
        
        .cancel-btn, .confirm-btn {
            padding: 10px 20px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        }
        
        .cancel-btn {
            background: #6c757d;
            color: white;
        }
        
        .cancel-btn:hover {
            background: #5a6268;
        }
        
        .confirm-btn {
            background: #28a745;
            color: white;
        }
        
        .confirm-btn:hover {
            background: #218838;
        }`;
    
    // 添加到页面
    document.head.appendChild(style);
    document.body.appendChild(modal);
    
    // 全局函数
    window.closePaymentConfirmation = function() {
        document.body.removeChild(modal);
        document.head.removeChild(style);
        delete window.closePaymentConfirmation;
        delete window.confirmPayment;
        delete window.pendingPaymentData;
    };
    
    window.confirmPayment = function() {
        const paymentData = window.pendingPaymentData;
        if (!paymentData) {
            console.error('支付数据丢失');
            alert('支付数据错误，请重试');
            return;
        }
        
        console.log('开始确认支付，数据：', paymentData);
        closePaymentConfirmation();
        executePayment(paymentData);
    };
}

// 获取支付类型中文名称
function getPaymentTypeName(type) {
    const typeMap = {
        'alipay': '支付宝',
        'wxpay': '微信支付'
    };
    return typeMap[type] || type;
}

// 执行支付提交
function executePayment(paymentData) {
    console.log('开始执行支付提交', paymentData);
    console.log('目标URL:', API_CONFIG.payment.url);
    
    // 验证必要参数
    if (!API_CONFIG.payment.url || !paymentData.pid || !paymentData.amount) {
        console.error('支付参数不完整');
        alert('支付参数不完整，请重试');
        resetPaymentButtonState();
        return;
    }
    
    // 检查是否在开发者工具环境
    if (window.console && (window.console._commandLineAPI || window.console.__commandLineAPI)) {
        console.warn('检测到开发者工具环境，可能影响支付跳转');
    }
    
    // 设置全局支付状态，防止重复提交
    if (window.paymentInProgress) {
        console.log('支付已在进行中，忽略重复提交');
        return;
    }
    window.paymentInProgress = true;
    
    try {
        // 防拦截方案1：模拟真实浏览器环境
        console.log('尝试防拦截方案1：真实浏览器环境');
        
        // 添加随机延迟，模拟真实用户行为
        new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
        
        createStealthPaymentForm(paymentData);
        
    } catch (error) {
        console.error('防拦截方案1失败，尝试方案2:', error);
        
        try {
            // 防拦截方案2：延时提交
            console.log('尝试防拦截方案2：延时提交');
            setTimeout(() => {
                tryDelayedPaymentSubmit(paymentData);
            }, 500);
            
        } catch (directError) {
            console.error('防拦截方案2失败，尝试方案3:', directError);
            
            try {
                // 防拦截方案3：分步提交
                console.log('尝试防拦截方案3：分步提交');
                createStepByStepPayment(paymentData);
                
            } catch (iframeError) {
                console.error('所有防拦截方案都失败:', iframeError);
                alert('支付被拦截，请尝试：1）关闭浏览器广告拦截 2）更换浏览器 3）联系客服');
                resetPaymentButtonState();
            }
        }
    } finally {
        // 清理支付状态
        setTimeout(() => {
            window.paymentInProgress = false;
        }, 3000);
    }
}

// 方法2：直接跳转方式（备用方案1）
function tryDirectPaymentRedirect(paymentData) {
    console.log('尝试直接跳转方式');
    
    // 构建GET请求URL（某些支付平台支持）
    const params = new URLSearchParams();
    Object.keys(paymentData).forEach(key => {
        if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
            params.append(key, String(paymentData[key]));
        }
    });
    
    const redirectUrl = `${API_CONFIG.payment.url}?${params.toString()}`;
    console.log('直接跳转URL:', redirectUrl);
    
    try {
        // 尝试打开新窗口
        const paymentWindow = window.open(redirectUrl, '_blank');
        
        if (paymentWindow && !paymentWindow.closed) {
            console.log('直接跳转成功，已打开支付页面');
            alert('正在跳转到支付页面，请在新打开的窗口中完成支付');
            return true;
        } else {
            console.log('弹窗被阻止或无法创建');
            throw new Error('弹窗被浏览器阻止');
        }
        
    } catch (error) {
        console.error('直接跳转失败:', error);
        throw new Error('直接跳转失败: ' + error.message);
    }
}

// 防拦截方案1：模拟真实浏览器环境
function createStealthPaymentForm(paymentData) {
    console.log('使用防拦截表单提交，URL:', API_CONFIG.payment.url);
    
    // 清理可能存在的旧表单
    const existingForm = document.getElementById('stealthPaymentForm');
    if (existingForm) {
        existingForm.remove();
    }
    
    // 创建真实浏览器环境下的表单
    const form = document.createElement('form');
    form.id = 'stealthPaymentForm';
    form.method = 'POST';
    form.action = API_CONFIG.payment.url;
    form.target = '_self';
    
    // 添加防拦截属性和请求头伪装
    form.style.display = 'none';
    form.setAttribute('enctype', 'application/x-www-form-urlencoded');
    form.setAttribute('accept-charset', 'utf-8');
    form.setAttribute('data-user-agent', navigator.userAgent);
    form.setAttribute('data-referrer', document.referrer || window.location.href);
    
    // 模拟真实浏览器User-Agent
    const userAgent = document.createElement('input');
    userAgent.type = 'hidden';
    userAgent.name = 'user_agent';
    userAgent.value = navigator.userAgent;
    form.appendChild(userAgent);
    
    // 添加所有支付参数
    Object.keys(paymentData).forEach(key => {
        if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = String(paymentData[key]);
            form.appendChild(input);
        }
    });
    
    document.body.appendChild(form);
    
    // 模拟用户点击行为
    setTimeout(() => {
        try {
            // 创建虚拟点击事件
            const submitBtn = document.createElement('input');
            submitBtn.type = 'submit';
            submitBtn.style.display = 'none';
            form.appendChild(submitBtn);
            
            // 模拟真实提交
            form.submit();
            console.log('防拦截表单提交成功');
            alert('正在跳转到支付页面...');
            
        } catch (error) {
            console.error('防拦截表单提交失败:', error);
            throw error;
        }
    }, 100);
}

// 防拦截方案2：延时提交
function tryDelayedPaymentSubmit(paymentData) {
    console.log('使用延时提交方式');
    
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = API_CONFIG.payment.url;
    form.target = '_self';
    form.style.display = 'none';
    
    // 添加参数
    Object.keys(paymentData).forEach(key => {
        if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = String(paymentData[key]);
            form.appendChild(input);
        }
    });
    
    document.body.appendChild(form);
    
    // 延时提交，模拟用户思考时间
    setTimeout(() => {
        try {
            form.submit();
            console.log('延时提交成功');
        } catch (error) {
            console.error('延时提交失败:', error);
            throw error;
        }
    }, 800);
}

// 防拦截方案3：分步提交
function createStepByStepPayment(paymentData) {
    console.log('使用分步提交方式');
    
    // 第一步：创建表单但不立即提交
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = API_CONFIG.payment.url;
    form.target = '_self';
    form.style.display = 'none';
    
    // 分批添加参数，避免一次性提交过多数据被拦截
    const keys = Object.keys(paymentData);
    const batchSize = Math.ceil(keys.length / 3);
    
    keys.slice(0, batchSize).forEach(key => {
        if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = String(paymentData[key]);
            form.appendChild(input);
        }
    });
    
    document.body.appendChild(form);
    
    // 第二步：分批添加剩余参数
    setTimeout(() => {
        keys.slice(batchSize, batchSize * 2).forEach(key => {
            if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                input.value = String(paymentData[key]);
                form.appendChild(input);
            }
        });
    }, 200);
    
    // 第三步：完成参数添加并提交
    setTimeout(() => {
        keys.slice(batchSize * 2).forEach(key => {
            if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                input.value = String(paymentData[key]);
                form.appendChild(input);
            }
        });
        
        try {
            form.submit();
            console.log('分步提交成功');
        } catch (error) {
            console.error('分步提交失败:', error);
            throw error;
        }
    }, 400);
}

// 方法3：iframe提交（备用方案2）
function tryIframePaymentSubmit(paymentData) {
    console.log('尝试iframe提交方式');
    
    try {
        // 清理可能存在的旧元素
        const existingIframe = document.getElementById('paymentIframe');
        const existingForm = document.getElementById('iframePaymentForm');
        
        if (existingIframe) document.body.removeChild(existingIframe);
        if (existingForm) document.body.removeChild(existingForm);
        
        // 创建iframe
        const iframe = document.createElement('iframe');
        iframe.id = 'paymentIframe';
        iframe.name = 'paymentIframe';
        iframe.style.position = 'absolute';
        iframe.style.top = '-1000px';
        iframe.style.left = '-1000px';
        iframe.style.width = '1px';
        iframe.style.height = '1px';
        iframe.style.border = 'none';
        
        document.body.appendChild(iframe);
        
        // 创建表单，target指向iframe
        const form = document.createElement('form');
        form.id = 'iframePaymentForm';
        form.method = 'POST';
        form.action = API_CONFIG.payment.url;
        form.target = 'paymentIframe';
        
        // 添加参数
        Object.keys(paymentData).forEach(key => {
            if (paymentData[key] !== undefined && paymentData[key] !== null && paymentData[key] !== '') {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                input.value = String(paymentData[key]);
                form.appendChild(input);
            }
        });
        
        document.body.appendChild(form);
        console.log('iframe表单已创建，提交到:', API_CONFIG.payment.url);
        
        // 提交表单
        form.submit();
        console.log('iframe表单提交成功');
        
        // 显示提示
        alert('正在跳转到支付页面，请稍等...');
        
        // 清理元素
        setTimeout(() => {
            if (iframe.parentNode) document.body.removeChild(iframe);
            if (form.parentNode) document.body.removeChild(form);
            console.log('iframe元素已清理');
        }, 2000);
        
    } catch (error) {
        console.error('iframe提交失败:', error);
        throw new Error('iframe提交失败: ' + error.message);
    }
}

// 生成MD5签名
function generateSign(params) {
    // 按键名排序
    const sortedKeys = Object.keys(params).sort();
    
    // 拼接字符串
    let signString = '';
    sortedKeys.forEach(key => {
        const value = params[key];
        // 只处理非空值，排除sign和sign_type
        if (value !== undefined && value !== null && value !== '' && key !== 'sign' && key !== 'sign_type') {
            signString += key + '=' + value + '&';
        }
    });
    
    // 移除最后一个&，添加商户密钥
    signString = signString.slice(0, -1) + API_CONFIG.payment.key;
    
    console.log('签名原文:', signString);
    console.log('签名结果:', md5(signString));
    
    // 计算MD5并转为大写
    return md5(signString).toUpperCase();
}

// MD5哈希函数实现
function md5(str) {
    // 使用标准的MD5算法实现
    function md5cycle(x, k) {
        let a = x[0], b = x[1], c = x[2], d = x[3];
        
        a = ff(a, b, c, d, k[0], 7, -680876936);
        d = ff(d, a, b, c, k[1], 12, -389564586);
        c = ff(c, d, a, b, k[2], 17, 606105819);
        b = ff(b, c, d, a, k[3], 22, -1044525330);
        a = ff(a, b, c, d, k[4], 7, -176418897);
        d = ff(d, a, b, c, k[5], 12, 1200080426);
        c = ff(c, d, a, b, k[6], 17, -1473231341);
        b = ff(b, c, d, a, k[7], 22, -45705983);
        a = ff(a, b, c, d, k[8], 7, 1770035416);
        d = ff(d, a, b, c, k[9], 12, -1958414417);
        c = ff(c, d, a, b, k[10], 17, -42063);
        b = ff(b, c, d, a, k[11], 22, -1990404162);
        a = ff(a, b, c, d, k[12], 7, 1804603682);
        d = ff(d, a, b, c, k[13], 12, -40341101);
        c = ff(c, d, a, b, k[14], 17, -1502002290);
        b = ff(b, c, d, a, k[15], 22, 1236535329);
        
        a = gg(a, b, c, d, k[1], 5, -165796510);
        d = gg(d, a, b, c, k[6], 9, -1069501632);
        c = gg(c, d, a, b, k[11], 14, 643717713);
        b = gg(b, c, d, a, k[0], 20, -373897302);
        a = gg(a, b, c, d, k[5], 5, -701558691);
        d = gg(d, a, b, c, k[10], 9, 38016083);
        c = gg(c, d, a, b, k[15], 14, -660478335);
        b = gg(b, c, d, a, k[4], 20, -405537848);
        a = gg(a, b, c, d, k[9], 5, 568446438);
        d = gg(d, a, b, c, k[14], 9, -1019803690);
        c = gg(c, d, a, b, k[3], 14, -187363961);
        b = gg(b, c, d, a, k[8], 20, 1163531501);
        a = gg(a, b, c, d, k[13], 5, -1444681467);
        d = gg(d, a, b, c, k[2], 9, -51403784);
        c = gg(c, d, a, b, k[7], 14, 1735328473);
        b = gg(b, c, d, a, k[12], 20, -1926607734);
        
        a = hh(a, b, c, d, k[5], 4, -378558);
        d = hh(d, a, b, c, k[8], 11, -2022574463);
        c = hh(c, d, a, b, k[11], 16, 1839030562);
        b = hh(b, c, d, a, k[14], 23, -35309556);
        a = hh(a, b, c, d, k[1], 4, -1530992060);
        d = hh(d, a, b, c, k[4], 11, 1272893353);
        c = hh(c, d, a, b, k[7], 16, -155497632);
        b = hh(b, c, d, a, k[10], 23, -1094730640);
        a = hh(a, b, c, d, k[13], 4, 681279174);
        d = hh(d, a, b, c, k[0], 11, -358537222);
        c = hh(c, d, a, b, k[3], 16, -722521979);
        b = hh(b, c, d, a, k[6], 23, 76029189);
        a = hh(a, b, c, d, k[9], 4, -640364487);
        d = hh(d, a, b, c, k[12], 11, -421815835);
        c = hh(c, d, a, b, k[15], 16, 530742520);
        b = hh(b, c, d, a, k[2], 23, -995338651);
        
        a = ii(a, b, c, d, k[0], 6, -198630844);
        d = ii(d, a, b, c, k[7], 10, 1126891415);
        c = ii(c, d, a, b, k[14], 15, -1416354905);
        b = ii(b, c, d, a, k[5], 21, -57434055);
        a = ii(a, b, c, d, k[12], 6, 1700485571);
        d = ii(d, a, b, c, k[3], 10, -1894986606);
        c = ii(c, d, a, b, k[10], 15, -1051523);
        b = ii(b, c, d, a, k[1], 21, -2054922799);
        a = ii(a, b, c, d, k[8], 6, 1873313359);
        d = ii(d, a, b, c, k[15], 10, -30611744);
        c = ii(c, d, a, b, k[6], 15, -1560198380);
        b = ii(b, c, d, a, k[13], 21, 1309151649);
        a = ii(a, b, c, d, k[4], 6, -145523070);
        d = ii(d, a, b, c, k[11], 10, -1120210379);
        c = ii(c, d, a, b, k[2], 15, 718787259);
        b = ii(b, c, d, a, k[9], 21, -343485551);
        
        x[0] = add32(a, x[0]);
        x[1] = add32(b, x[1]);
        x[2] = add32(c, x[2]);
        x[3] = add32(d, x[3]);
    }
    
    function cmn(q, a, b, x, s, t) {
        a = add32(add32(a, q), add32(x, t));
        return add32((a << s) | (a >>> (32 - s)), b);
    }
    
    function ff(a, b, c, d, x, s, t) {
        return cmn((b & c) | ((~b) & d), a, b, x, s, t);
    }
    
    function gg(a, b, c, d, x, s, t) {
        return cmn((b & d) | (c & (~d)), a, b, x, s, t);
    }
    
    function hh(a, b, c, d, x, s, t) {
        return cmn(b ^ c ^ d, a, b, x, s, t);
    }
    
    function ii(a, b, c, d, x, s, t) {
        return cmn(c ^ (b | (~d)), a, b, x, s, t);
    }
    
    function md51(s) {
        let n = s.length,
            state = [1732584193, -271733879, -1732584194, 271733878],
            i, length, tail;
        
        for (i = 64; i <= s.length; i += 64) {
            md5cycle(state, md5blk(s.substring(i - 64, i)));
        }
        
        s = s.substring(i - 64);
        length = s.length;
        tail = new Array(64);
        
        for (i = 0; i < length; i++) {
            tail[i] = s.charCodeAt(i);
        }
        
        tail[length] = 0x80;
        if (length >= 56) {
            md5cycle(state, tail);
            for (i = 0; i < 64; i++) tail[i] = 0;
        }
        
        tail[56] = n * 8;
        md5cycle(state, tail);
        return state;
    }
    
    function md5blk(s) {
        let md5blks = new Array(16);
        
        for (let i = 0; i < 64; i += 4) {
            md5blks[i >> 2] = s.charCodeAt(i) + (s.charCodeAt(i + 1) << 8) + 
                             (s.charCodeAt(i + 2) << 16) + (s.charCodeAt(i + 3) << 24);
        }
        return md5blks;
    }
    
    function rhex(n) {
        let s = '', j = 0;
        
        for (; j < 4; j++) {
            s += hexChars[(n >> (j * 8 + 4)) & 0x0F] + 
                 hexChars[(n >> (j * 8)) & 0x0F];
        }
        return s;
    }
    
    function hex(x) {
        for (let i = 0; i < x.length; i++) {
            x[i] = rhex(x[i]);
        }
        return x.join('');
    }
    
    let hexChars = '0123456789abcdef'.split('');
    let state = md51(str);
    
    return hex(state);
}

function add32(a, b) {
    return (a + b) & 0xFFFFFFFF;
}

// 获取客户端IP地址
function getClientIP() {
    // 尝试从多个来源获取真实IP
    try {
        // 使用常见的IP获取服务
        if (typeof fetch !== 'undefined') {
            // 异步获取IP（这里先返回默认值）
            return '127.0.0.1';
        }
    } catch (error) {
        console.warn('无法获取真实IP，使用默认值:', error);
    }
    return '127.0.0.1';
}

// 重置支付按钮状态
function resetPaymentButtonState() {
    const payBtn = document.getElementById('payBtn');
    if (payBtn) {
        payBtn.disabled = false;
        payBtn.textContent = '立即支付';
    }
}

// USDT支付处理 - 跳转到专门的HTML页面
async function handleUsdtPayment(amount, orderId) {
    try {
        console.log('开始USDT支付，金额：', amount, '订单号：', orderId);
        
        // 跳转到USDT支付页面，传递必要参数
        const params = new URLSearchParams({
            amount: amount,
            orderId: orderId
        });
        
        window.location.href = `usdt-payment.html?${params.toString()}`;
        
    } catch (error) {
        console.error('USDT支付初始化失败:', error);
        alert('USDT支付初始化失败，请重试');
        resetPaymentButtonState();
    }
}

// USDT支付相关函数已移除 - 现在使用专门的HTML页面

// 开始倒计时
function startCountdown(seconds) {
    let remaining = seconds;
    
    // 清理之前的倒计时
    if (window.countdownInterval) {
        clearInterval(window.countdownInterval);
    }
    
    const display = document.getElementById('countdownDisplay');
    
    window.countdownInterval = setInterval(() => {
        const minutes = Math.floor(remaining / 60);
        const secs = remaining % 60;
        
        // 格式化显示
        const timeStr = `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        if (display) {
            display.textContent = timeStr;
        }
        
        // 倒计时结束
        if (remaining <= 0) {
            clearInterval(window.countdownInterval);
            window.countdownInterval = null;
            alert('支付超时，订单已自动取消');
            closeUsdtPayment();
            return;
        }
        
        remaining--;
    }, 1000);
}

// 生成USDT地址
function generateUsdtAddress() {
    // 这里使用示例地址，实际应该从后端获取
    const sampleAddresses = [
        'TLqkd1ZF8DjbPXrWhWbLLULvRoCiAW9SYN',
        'TQn9Y2khEsLMWD2z8G8YxEJd1vYv1hG4j',
        'TKmR8qN8fL2mP5wQ7xE3tY6uI1oP8sA9z'
    ];
    
    // 随机选择一个地址
    return sampleAddresses[Math.floor(Math.random() * sampleAddresses.length)];
}

// 生成二维码
function generateQrCode(address) {
    const qrContainer = document.getElementById('usdtQrCode');
    if (!qrContainer) return;
    
    // 这里使用简单的占位符，实际应该使用QR码库
    qrContainer.innerHTML = `
        <div class="qr-code-display">
            <div class="qr-placeholder">📱</div>
            <div class="qr-text">扫描二维码转账</div>
        </div>
    `;
}

// 模拟支付功能（保留作为备用）
async function simulatePayment(amount, paymentType) {
    console.log('模拟支付功能已停用，请使用真实支付');
    alert('支付功能已重新对接，请使用真实支付');
}